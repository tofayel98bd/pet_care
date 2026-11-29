package com.petscare.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import java.util.regex.Pattern;

@Service
public class AiTriageService {

    private static final Logger log = LoggerFactory.getLogger(AiTriageService.class);
    private static final int DAILY_USER_QUOTA = 20;
    private static final Set<String> VALID_URGENCIES = Set.of("LOW", "MEDIUM", "HIGH", "CRITICAL");
    private static final Pattern INJECTION_PATTERN = Pattern.compile(
            "(?i)(ignore\\s+previous|system\\s+prompt|you\\s+are\\s+now|jailbreak|<script|bypass\\s+rules)");

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;
    private final String geminiApiKey;
    private final String promptTemplate;

    private final AtomicInteger consecutiveFailures = new AtomicInteger(0);
    private final AtomicLong circuitOpenUntilEpochMs = new AtomicLong(0);

    public AiTriageService(
            StringRedisTemplate redisTemplate,
            ObjectMapper objectMapper,
            @Value("${GEMINI_API_KEY:}") String geminiApiKey) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
        this.geminiApiKey = geminiApiKey;

        SimpleClientHttpRequestFactory rf = new SimpleClientHttpRequestFactory();
        rf.setConnectTimeout(4000);
        rf.setReadTimeout(8000);
        this.restClient = RestClient.builder().requestFactory(rf).build();

        try {
            var res = new ClassPathResource("prompts/triage_v1.txt");
            this.promptTemplate = new String(res.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new IllegalStateException("Missing prompts/triage_v1.txt", e);
        }
    }

    public record TriageResult(
            String urgency,
            List<String> firstAidSteps,
            String recommendedSpecialty,
            String disclaimer,
            String source,
            long latencyMs
    ) {}

    public TriageResult analyze(String animalCategory, String symptoms, String username) {
        long start = System.currentTimeMillis();

        // 1. Prompt-Injection Guardrail
        if (INJECTION_PATTERN.matcher(symptoms).find() || INJECTION_PATTERN.matcher(animalCategory).find()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsafe input detected");
        }

        // 2. User-Level Daily Quota (Redis)
        enforceQuota(username);

        // 3. Semantic/Exact Response Cache (Redis)
        String cacheKey = "ai:triage:" + sha256(animalCategory.trim().toLowerCase() + "|" + symptoms.trim().toLowerCase());
        try {
            String cached = redisTemplate.opsForValue().get(cacheKey);
            if (cached != null) {
                TriageResult hit = objectMapper.readValue(cached, TriageResult.class);
                return new TriageResult(hit.urgency(), hit.firstAidSteps(), hit.recommendedSpecialty(),
                        hit.disclaimer(), "cache", System.currentTimeMillis() - start);
            }
        } catch (Exception ignored) {
        }

        // 4. Call Gemini Free Tier if configured & circuit is closed
        TriageResult result;
        if (!geminiApiKey.isBlank() && System.currentTimeMillis() >= circuitOpenUntilEpochMs.get()) {
            result = callGeminiWithRetry(animalCategory, symptoms, start);
        } else {
            result = deterministicFallback(animalCategory, symptoms, start);
        }

        try {
            redisTemplate.opsForValue().set(cacheKey, objectMapper.writeValueAsString(result), Duration.ofHours(24));
        } catch (Exception ignored) {
        }

        return result;
    }

    private void enforceQuota(String username) {
        String quotaKey = "ai:quota:" + username + ":" + LocalDate.now();
        try {
            Long count = redisTemplate.opsForValue().increment(quotaKey);
            if (count != null && count == 1L) {
                redisTemplate.expire(quotaKey, Duration.ofHours(24));
            }
            if (count != null && count > DAILY_USER_QUOTA) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Daily AI triage quota exceeded");
            }
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception ignored) {
        }
    }

    private TriageResult callGeminiWithRetry(String animalCategory, String symptoms, long start) {
        String prompt = promptTemplate
                .replace("{{animalCategory}}", animalCategory.trim())
                .replace("{{symptoms}}", symptoms.trim());

        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of(
                        "responseMimeType", "application/json",
                        "temperature", 0.2,
                        "maxOutputTokens", 300
                )
        );

        String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + geminiApiKey;

        for (int attempt = 1; attempt <= 2; attempt++) {
            try {
                String raw = restClient.post()
                        .uri(url)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(String.class);

                JsonNode root = objectMapper.readTree(raw);
                String text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
                JsonNode parsed = objectMapper.readTree(text);

                String urgency = parsed.path("urgency").asText("").toUpperCase();
                if (!VALID_URGENCIES.contains(urgency)) {
                    throw new IllegalStateException("Invalid urgency from AI");
                }
                List<String> steps = objectMapper.convertValue(
                        parsed.path("firstAidSteps"),
                        objectMapper.getTypeFactory().constructCollectionType(List.class, String.class));
                if (steps == null || steps.isEmpty()) {
                    throw new IllegalStateException("Empty firstAidSteps from AI");
                }
                String specialty = parsed.path("recommendedSpecialty").asText("Emergency Care");
                String disclaimer = parsed.path("disclaimer").asText("Please seek professional veterinary care immediately.");

                consecutiveFailures.set(0);
                return new TriageResult(urgency, steps, specialty, disclaimer, "gemini", System.currentTimeMillis() - start);
            } catch (Exception ex) {
                log.warn("Gemini triage attempt {} failed: {}", attempt, ex.getMessage());
            }
        }

        if (consecutiveFailures.incrementAndGet() >= 3) {
            circuitOpenUntilEpochMs.set(Instant.now().plusSeconds(60).toEpochMilli());
            log.warn("AI Triage circuit breaker opened for 60s");
        }
        return deterministicFallback(animalCategory, symptoms, start);
    }

    private TriageResult deterministicFallback(String animalCategory, String symptoms, long start) {
        String lower = symptoms.toLowerCase();
        String urgency = (lower.contains("bleed") || lower.contains("unconscious") || lower.contains("breathe")
                || lower.contains("fracture") || lower.contains("poison")) ? "CRITICAL" : "HIGH";

        return new TriageResult(
                urgency,
                List.of(
                        "Keep the " + animalCategory + " calm, warm, and in a safe quiet area.",
                        "Do not give human medication or force food/water.",
                        "If bleeding, apply gentle pressure with a clean cloth and submit an Emergency Rescue request."
                ),
                "Emergency Care",
                "Automated triage fallback. Contact a licensed veterinarian or submit an emergency rescue immediately.",
                "fallback",
                System.currentTimeMillis() - start
        );
    }

    private String sha256(String value) {
        try {
            byte[] hashed = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
