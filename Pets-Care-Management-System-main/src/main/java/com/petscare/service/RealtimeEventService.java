package com.petscare.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Horizontal-scaling SSE broadcaster backed by Redis Pub/Sub.
 */
@Service
public class RealtimeEventService implements MessageListener {

    public static final String EMERGENCY_CHANNEL = "petscare:events:emergency";
    private static final Logger log = LoggerFactory.getLogger(RealtimeEventService.class);
    private static final long SSE_TIMEOUT_MS = 300_000L; // 5 minutes

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final ConcurrentHashMap<Integer, CopyOnWriteArrayList<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public RealtimeEventService(StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    public SseEmitter subscribeEmergency(Integer appId) {
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MS);
        emitters.computeIfAbsent(appId, k -> new CopyOnWriteArrayList<>()).add(emitter);

        Runnable cleanup = () -> removeEmitter(appId, emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(e -> cleanup.run());

        try {
            emitter.send(SseEmitter.event()
                    .name("connected")
                    .data(Map.of("emergencyAppId", appId, "timestamp", Instant.now().toString())));
        } catch (IOException e) {
            removeEmitter(appId, emitter);
        }
        return emitter;
    }

    public void publishEmergencyUpdate(Integer appId, String status, String detail) {
        try {
            String payload = objectMapper.writeValueAsString(Map.of(
                    "emergencyAppId", appId,
                    "status", status,
                    "detail", detail != null ? detail : "",
                    "timestamp", Instant.now().toString()
            ));
            redisTemplate.convertAndSend(EMERGENCY_CHANNEL, payload);
        } catch (Exception ex) {
            log.warn("Failed to publish emergency event to Redis: {}", ex.getMessage());
        }
    }

    @Override
    public void onMessage(Message message, byte[] pattern) {
        try {
            String json = new String(message.getBody(), StandardCharsets.UTF_8);
            @SuppressWarnings("unchecked")
            Map<String, Object> data = objectMapper.readValue(json, Map.class);
            Integer appId = ((Number) data.get("emergencyAppId")).intValue();

            List<SseEmitter> list = emitters.get(appId);
            if (list == null || list.isEmpty()) {
                return;
            }
            for (SseEmitter emitter : list) {
                try {
                    emitter.send(SseEmitter.event().name("status_update").data(data));
                } catch (IOException ex) {
                    removeEmitter(appId, emitter);
                }
            }
        } catch (Exception ex) {
            log.warn("Failed to process Redis Pub/Sub message: {}", ex.getMessage());
        }
    }

    @Scheduled(fixedRate = 25000)
    public void sendHeartbeats() {
        emitters.forEach((appId, list) -> {
            for (SseEmitter emitter : list) {
                try {
                    emitter.send(SseEmitter.event().comment("ping"));
                } catch (IOException ex) {
                    removeEmitter(appId, emitter);
                }
            }
        });
    }

    private void removeEmitter(Integer appId, SseEmitter emitter) {
        List<SseEmitter> list = emitters.get(appId);
        if (list != null) {
            list.remove(emitter);
            if (list.isEmpty()) {
                emitters.remove(appId, list);
            }
        }
    }
}
