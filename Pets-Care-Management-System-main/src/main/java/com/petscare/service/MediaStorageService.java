package com.petscare.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

/**
 * Stores validated images (JPEG/PNG/WEBP via magic-byte inspection) in S3/Cloudflare R2
 * when configured, or local disk fallback in development.
 */
@Service
public class MediaStorageService {

    private static final Logger log = LoggerFactory.getLogger(MediaStorageService.class);
    private static final long MAX_BYTES = 5L * 1024 * 1024; // 5 MB

    private final S3Client s3Client;
    private final String bucket;
    private final Path localFallbackDir;

    public MediaStorageService(
            @Value("${app.s3.endpoint:}") String endpoint,
            @Value("${app.s3.bucket:petscare-media}") String bucket,
            @Value("${app.s3.access-key:}") String accessKey,
            @Value("${app.s3.secret-key:}") String secretKey,
            @Value("${app.media.local-dir:/tmp/petscare-media}") String localDir) {
        this.bucket = bucket;
        this.localFallbackDir = Path.of(localDir);

        if (!endpoint.isBlank() && !accessKey.isBlank() && !secretKey.isBlank()) {
            this.s3Client = S3Client.builder()
                    .endpointOverride(URI.create(endpoint))
                    .region(Region.of("auto"))
                    .credentialsProvider(StaticCredentialsProvider.create(
                            AwsBasicCredentials.create(accessKey, secretKey)))
                    .forcePathStyle(true)
                    .build();
            log.info("MediaStorageService initialized with S3/R2 endpoint");
        } else {
            this.s3Client = null;
            try {
                Files.createDirectories(this.localFallbackDir);
            } catch (IOException e) {
                throw new IllegalStateException("Cannot create local media directory", e);
            }
            log.info("MediaStorageService initialized with local fallback directory");
        }
    }

    public record UploadResult(String mediaKey, String contentType, long size) {}

    public UploadResult storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image file is required");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Image exceeds 5 MB limit");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Failed to read uploaded file");
        }

        DetectedType detected = detectImageMagicBytes(bytes);
        String key = UUID.randomUUID() + "." + detected.extension();

        if (s3Client != null) {
            s3Client.putObject(
                    PutObjectRequest.builder()
                            .bucket(bucket)
                            .key(key)
                            .contentType(detected.mimeType())
                            .build(),
                    RequestBody.fromBytes(bytes));
        } else {
            try {
                Files.write(localFallbackDir.resolve(key), bytes);
            } catch (IOException e) {
                throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store image");
            }
        }

        return new UploadResult(key, detected.mimeType(), bytes.length);
    }

    public byte[] loadImage(String key) {
        if (key == null || !key.matches("^[a-fA-F0-9\\-]+\\.(jpg|png|webp)$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid media key");
        }

        if (s3Client != null) {
            try (var stream = s3Client.getObject(GetObjectRequest.builder().bucket(bucket).key(key).build())) {
                return stream.readAllBytes();
            } catch (Exception e) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Media not found");
            }
        }

        Path path = localFallbackDir.resolve(key).normalize();
        if (!path.startsWith(localFallbackDir) || !Files.exists(path)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Media not found");
        }
        try {
            return Files.readAllBytes(path);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to read media");
        }
    }

    private record DetectedType(String extension, String mimeType) {}

    private DetectedType detectImageMagicBytes(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return new DetectedType("jpg", "image/jpeg");
        }
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G'
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return new DetectedType("png", "image/png");
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return new DetectedType("webp", "image/webp");
        }
        throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Only JPEG, PNG, and WEBP images are allowed");
    }
}
