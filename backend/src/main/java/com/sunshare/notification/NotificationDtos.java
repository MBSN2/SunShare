package com.sunshare.notification;

import java.time.Instant;
import java.util.List;

public class NotificationDtos {

    public record NotificationResponse(
            Long id,
            String message,
            Instant readAt,
            Instant createdAt,
            boolean read
    ) {
        public static NotificationResponse from(Notification n) {
            return new NotificationResponse(
                    n.getId(),
                    n.getMessage(),
                    n.getReadAt(),
                    n.getCreatedAt(),
                    n.getReadAt() != null
            );
        }
    }

    public record NotificationListResponse(
            long unreadCount,
            List<NotificationResponse> items
    ) {}
}
