package com.sunshare.notification;

import com.sunshare.auth.User;
import com.sunshare.common.ResourceNotFoundException;
import com.sunshare.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final SecurityUtils securityUtils;

    @Transactional
    public void notifyUser(User user, String message) {
        String safeMessage = message.length() > 500 ? message.substring(0, 497) + "..." : message;
        Notification notification = Notification.builder()
                .user(user)
                .message(safeMessage)
                .build();
        notificationRepository.save(notification);
    }

    @Transactional(readOnly = true)
    public NotificationDtos.NotificationListResponse listMyNotifications() {
        Long userId = securityUtils.getCurrentPrincipal().getId();
        List<NotificationDtos.NotificationResponse> items = notificationRepository
                .findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(NotificationDtos.NotificationResponse::from)
                .toList();
        long unreadCount = notificationRepository.countByUserIdAndReadAtIsNull(userId);
        return new NotificationDtos.NotificationListResponse(unreadCount, items);
    }

    @Transactional
    public NotificationDtos.NotificationResponse markAsRead(Long id) {
        Long userId = securityUtils.getCurrentPrincipal().getId();
        Notification notification = notificationRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (notification.getReadAt() == null) {
            notification.setReadAt(Instant.now());
            notification = notificationRepository.save(notification);
        }
        return NotificationDtos.NotificationResponse.from(notification);
    }

    @Transactional
    public int markAllAsRead() {
        Long userId = securityUtils.getCurrentPrincipal().getId();
        return notificationRepository.markAllAsRead(userId, Instant.now());
    }
}
