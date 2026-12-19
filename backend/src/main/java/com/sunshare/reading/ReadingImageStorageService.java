package com.sunshare.reading;

import com.sunshare.common.BadRequestException;
import com.sunshare.common.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import java.util.Iterator;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Shared secure document storage service for meter/inverter photographs (JPG/JPEG/PNG)
 * and installation electricity bills (PDF/JPG/JPEG/PNG).
 */
@Service
public class ReadingImageStorageService {

    private static final Pattern SAFE_IMAGE_FILENAME_PATTERN =
            Pattern.compile("^[a-fA-F0-9\\-]+\\.(jpg|png)$");
    private static final Pattern SAFE_BILL_FILENAME_PATTERN =
            Pattern.compile("^[a-fA-F0-9\\-]+\\.(jpg|png|pdf)$");

    private static final Set<String> IMAGE_EXTENSIONS = Set.of("jpg", "jpeg", "png");
    private static final Set<String> BILL_EXTENSIONS = Set.of("jpg", "jpeg", "png", "pdf");
    private static final Set<String> IMAGE_MIME_TYPES = Set.of("image/jpeg", "image/jpg", "image/png");
    private static final Set<String> BILL_MIME_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "application/pdf");

    private static final byte[] PNG_SIGNATURE = new byte[]{
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
    };

    private final Path imageStorageRoot;
    private final Path billStorageRoot;
    private final long maxImageSizeBytes;
    private final long maxBillSizeBytes;
    private final StoredFileRepository storedFileRepository;
    private final boolean persistInDb;

    public ReadingImageStorageService(
            @Value("${app.storage.reading-images-dir:./uploads/reading-images}") String imageStorageDir,
            @Value("${app.storage.installation-bills-dir:./uploads/installation-bills}") String billStorageDir,
            @Value("${app.storage.max-image-size-bytes:5242880}") long maxImageSizeBytes,
            @Value("${app.storage.max-bill-size-bytes:10485760}") long maxBillSizeBytes,
            StoredFileRepository storedFileRepository,
            @Value("${app.storage.persist-in-db:true}") boolean persistInDb) {
        this.imageStorageRoot = Paths.get(imageStorageDir).toAbsolutePath().normalize();
        this.billStorageRoot = Paths.get(billStorageDir).toAbsolutePath().normalize();
        this.maxImageSizeBytes = maxImageSizeBytes;
        this.maxBillSizeBytes = maxBillSizeBytes;
        this.storedFileRepository = storedFileRepository;
        this.persistInDb = persistInDb;
        try {
            Files.createDirectories(this.imageStorageRoot);
            Files.createDirectories(this.billStorageRoot);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize document storage directories", ex);
        }
    }

    public StoredImage store(MultipartFile file) {
        StoredDocument doc = storeInternal(
                file,
                imageStorageRoot,
                maxImageSizeBytes,
                false,
                "Photograph of the solar meter or inverter display is required"
        );
        return new StoredImage(doc.storedReference(), doc.mediaType(), doc.bytes());
    }

    public StoredDocument storeBill(MultipartFile file) {
        return storeInternal(
                file,
                billStorageRoot,
                maxBillSizeBytes,
                true,
                "Electricity bill document (PDF, JPG, JPEG, or PNG) is required"
        );
    }

    public LoadedImage load(String storedReference) {
        return loadFromRoot(storedReference, imageStorageRoot, "reading-images", SAFE_IMAGE_FILENAME_PATTERN, "Reading photograph not found");
    }

    public LoadedImage loadBill(String storedReference) {
        return loadFromRoot(storedReference, billStorageRoot, "installation-bills", SAFE_BILL_FILENAME_PATTERN, "Electricity bill document not found");
    }

    public void deleteQuietly(String storedReference) {
        deleteFromRootQuietly(storedReference, imageStorageRoot, "reading-images", SAFE_IMAGE_FILENAME_PATTERN);
    }

    public void deleteBillQuietly(String storedReference) {
        deleteFromRootQuietly(storedReference, billStorageRoot, "installation-bills", SAFE_BILL_FILENAME_PATTERN);
    }

    private StoredDocument storeInternal(
            MultipartFile file,
            Path root,
            long maxSizeBytes,
            boolean allowPdf,
            String requiredMessage) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException(requiredMessage);
        }
        if (file.getSize() > maxSizeBytes) {
            throw new BadRequestException(
                    "Uploaded file exceeds maximum allowed size of " + maxSizeBytes + " bytes");
        }

        validateDeclaredExtensionAndMime(file, allowPdf);

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BadRequestException("Failed to read uploaded file");
        }

        if (bytes.length == 0) {
            throw new BadRequestException("Uploaded file must not be empty");
        }
        if (bytes.length > maxSizeBytes) {
            throw new BadRequestException(
                    "Uploaded file exceeds maximum allowed size of " + maxSizeBytes + " bytes");
        }

        DocumentFormat detected = detectAndVerifyFormat(bytes, allowPdf);
        String uniqueName = UUID.randomUUID() + "." + detected.extension;
        Path target = resolveSafePath(root, uniqueName);

        try {
            Files.createDirectories(root);
            Files.write(target, bytes, StandardOpenOption.CREATE_NEW);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to persist uploaded document", ex);
        }

        if (persistInDb) {
            String bucket = allowPdf ? "installation-bills" : "reading-images";
            try {
                storedFileRepository.save(new StoredFile(
                        buildFileKey(bucket, uniqueName),
                        detected.mediaType.toString(),
                        bytes,
                        bytes.length,
                        Instant.now()
                ));
            } catch (RuntimeException ex) {
                try {
                    Files.deleteIfExists(target);
                } catch (IOException ignored) {
                    // Best-effort cleanup
                }
                throw ex;
            }
        }

        String sanitizedOriginal = sanitizeOriginalFilename(file.getOriginalFilename(), detected.extension);
        return new StoredDocument(
                uniqueName,
                sanitizedOriginal,
                detected.mediaType,
                bytes.length,
                bytes
        );
    }

    private LoadedImage loadFromRoot(
            String storedReference,
            Path root,
            String bucket,
            Pattern pattern,
            String notFoundMessage) {
        if (storedReference == null || storedReference.isBlank()) {
            throw new ResourceNotFoundException(notFoundMessage);
        }
        if (!pattern.matcher(storedReference).matches()) {
            throw new BadRequestException("Invalid document reference");
        }

        String lower = storedReference.toLowerCase(Locale.ROOT);
        MediaType mediaType;
        if (lower.endsWith(".png")) {
            mediaType = MediaType.IMAGE_PNG;
        } else if (lower.endsWith(".pdf")) {
            mediaType = MediaType.APPLICATION_PDF;
        } else {
            mediaType = MediaType.IMAGE_JPEG;
        }

        Path target = resolveSafePath(root, storedReference);
        if (Files.exists(target) && Files.isRegularFile(target)) {
            return new LoadedImage(new FileSystemResource(target), mediaType, storedReference);
        }

        if (persistInDb) {
            Optional<StoredFile> stored = storedFileRepository.findById(buildFileKey(bucket, storedReference));
            if (stored.isPresent()) {
                StoredFile file = stored.get();
                MediaType storedMediaType = mediaType;
                try {
                    storedMediaType = MediaType.parseMediaType(file.getContentType());
                } catch (Exception ignored) {
                    // Fallback to extension-derived media type
                }
                return new LoadedImage(new ByteArrayResource(file.getData()), storedMediaType, storedReference);
            }
        }

        throw new ResourceNotFoundException(notFoundMessage);
    }

    private void deleteFromRootQuietly(String storedReference, Path root, String bucket, Pattern pattern) {
        if (storedReference == null || !pattern.matcher(storedReference).matches()) {
            return;
        }
        try {
            Path target = resolveSafePath(root, storedReference);
            Files.deleteIfExists(target);
        } catch (Exception ignored) {
            // Best-effort cleanup on rollback
        }
        if (persistInDb) {
            try {
                storedFileRepository.deleteById(buildFileKey(bucket, storedReference));
            } catch (Exception ignored) {
                // Best-effort cleanup on rollback
            }
        }
    }

    private String buildFileKey(String bucket, String storedReference) {
        return bucket + "/" + storedReference;
    }

    private void validateDeclaredExtensionAndMime(MultipartFile file, boolean allowPdf) {
        String original = file.getOriginalFilename();
        if (original != null && !original.isBlank()) {
            int dot = original.lastIndexOf('.');
            if (dot >= 0 && dot < original.length() - 1) {
                String ext = original.substring(dot + 1).trim().toLowerCase(Locale.ROOT);
                Set<String> allowedExts = allowPdf ? BILL_EXTENSIONS : IMAGE_EXTENSIONS;
                if (!allowedExts.contains(ext)) {
                    throw new BadRequestException(allowPdf
                            ? "Unsupported file extension. Allowed extensions: PDF, JPG, JPEG, PNG."
                            : "Unsupported file extension. Allowed extensions: JPG, JPEG, PNG.");
                }
            } else {
                throw new BadRequestException("Uploaded file must have a valid extension.");
            }
        }

        String contentType = file.getContentType();
        if (contentType != null && !contentType.isBlank()) {
            String normalizedMime = contentType.split(";")[0].trim().toLowerCase(Locale.ROOT);
            Set<String> allowedMimes = allowPdf ? BILL_MIME_TYPES : IMAGE_MIME_TYPES;
            if (!allowedMimes.contains(normalizedMime)) {
                throw new BadRequestException(allowPdf
                        ? "Unsupported MIME type. Allowed types: application/pdf, image/jpeg, image/png."
                        : "Unsupported MIME type. Allowed types: image/jpeg, image/png.");
            }
        }
    }

    private String sanitizeOriginalFilename(String raw, String fallbackExt) {
        if (raw == null || raw.isBlank()) {
            return "document." + fallbackExt;
        }
        String base = raw.replace('\\', '/');
        int slash = base.lastIndexOf('/');
        if (slash >= 0) {
            base = base.substring(slash + 1);
        }
        String cleaned = base.replaceAll("[^a-zA-Z0-9._\\-]", "_").trim();
        if (cleaned.isEmpty() || cleaned.equals(".") || cleaned.equals("..")) {
            return "document." + fallbackExt;
        }
        return cleaned.length() > 255 ? cleaned.substring(0, 255) : cleaned;
    }

    private Path resolveSafePath(Path root, String fileName) {
        if (fileName.contains("..") || fileName.contains("/") || fileName.contains("\\")) {
            throw new BadRequestException("Invalid document filename");
        }
        Path target = root.resolve(fileName).normalize();
        if (!target.startsWith(root) || !root.equals(target.getParent())) {
            throw new BadRequestException("Invalid document storage path");
        }
        return target;
    }

    private DocumentFormat detectAndVerifyFormat(byte[] bytes, boolean allowPdf) {
        if (allowPdf && isPdfMagic(bytes)) {
            return DocumentFormat.PDF;
        }

        DocumentFormat candidate = null;
        if (isPngMagic(bytes)) {
            candidate = DocumentFormat.PNG;
        } else if (isJpegMagic(bytes)) {
            candidate = DocumentFormat.JPEG;
        }

        if (candidate == null || !verifyImageStructure(bytes, candidate)) {
            throw new BadRequestException(allowPdf
                    ? "Unsupported or invalid document file. Only valid PDF, JPG, JPEG, and PNG files are allowed."
                    : "Unsupported or invalid image file. Only valid JPG, JPEG, and PNG images are allowed.");
        }
        return candidate;
    }

    private boolean isPdfMagic(byte[] bytes) {
        if (bytes.length < 8) {
            return false;
        }
        String head = new String(bytes, 0, Math.min(bytes.length, 16), StandardCharsets.US_ASCII);
        return head.startsWith("%PDF-");
    }

    private boolean isPngMagic(byte[] bytes) {
        if (bytes.length < PNG_SIGNATURE.length) {
            return false;
        }
        for (int i = 0; i < PNG_SIGNATURE.length; i++) {
            if (bytes[i] != PNG_SIGNATURE[i]) {
                return false;
            }
        }
        return true;
    }

    private boolean isJpegMagic(byte[] bytes) {
        return bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF;
    }

    private boolean verifyImageStructure(byte[] bytes, DocumentFormat expected) {
        try (ImageInputStream iis = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            if (iis == null) {
                return false;
            }
            Iterator<ImageReader> readers = ImageIO.getImageReaders(iis);
            if (!readers.hasNext()) {
                return false;
            }
            ImageReader reader = readers.next();
            try {
                String formatName = reader.getFormatName();
                if (formatName == null) {
                    return false;
                }
                String normalized = formatName.trim().toLowerCase(Locale.ROOT);
                return expected == DocumentFormat.PNG
                        ? normalized.equals("png")
                        : (normalized.equals("jpeg") || normalized.equals("jpg"));
            } finally {
                reader.dispose();
            }
        } catch (IOException ex) {
            return false;
        }
    }

    private enum DocumentFormat {
        JPEG("jpg", MediaType.IMAGE_JPEG),
        PNG("png", MediaType.IMAGE_PNG),
        PDF("pdf", MediaType.APPLICATION_PDF);

        final String extension;
        final MediaType mediaType;

        DocumentFormat(String extension, MediaType mediaType) {
            this.extension = extension;
            this.mediaType = mediaType;
        }
    }

    public record StoredImage(String storedReference, MediaType mediaType, byte[] bytes) {}

    public record StoredDocument(
            String storedReference,
            String originalFilename,
            MediaType mediaType,
            long fileSizeBytes,
            byte[] bytes
    ) {}

    public record LoadedImage(Resource resource, MediaType mediaType, String filename) {}
}
