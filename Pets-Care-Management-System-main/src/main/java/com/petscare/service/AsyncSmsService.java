package com.petscare.service;

import com.petscare.utils.SMSService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class AsyncSmsService {

    private static final Logger log = LoggerFactory.getLogger(AsyncSmsService.class);

    @Async
    public void sendWithRetry(String phone, String message) {
        if (phone == null || phone.isBlank()) {
            return;
        }
        int maxAttempts = 3;
        long backoffMs = 1000L;
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                SMSService.sendSMS(phone, message);
                return;
            } catch (Exception ex) {
                log.warn("SMS send attempt {} failed: {}", attempt, ex.getMessage());
                if (attempt < maxAttempts) {
                    try {
                        Thread.sleep(backoffMs);
                        backoffMs *= 2;
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        return;
                    }
                }
            }
        }
    }
}
