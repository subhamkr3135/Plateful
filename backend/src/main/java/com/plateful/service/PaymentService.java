package com.plateful.service;

import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

@Service
@Slf4j
public class PaymentService {

    @Value("${app.razorpay.key-id}")
    private String razorpayKeyId;

    @Value("${app.razorpay.key-secret}")
    private String razorpayKeySecret;

    @Value("${app.razorpay.webhook-secret:}")
    private String razorpayWebhookSecret;

    /**
     * Creates a Razorpay order and returns the razorpay_order_id.
     * Amount is specified in INR — we convert to paise (smallest unit).
     */
    public String createRazorpayOrder(BigDecimal amountInr) {
        ensureConfigured();
        try {
            RazorpayClient client = new RazorpayClient(razorpayKeyId, razorpayKeySecret);

            JSONObject orderRequest = new JSONObject();
            orderRequest.put("amount", amountInr.movePointRight(2).longValueExact()); // paise
            orderRequest.put("currency", "INR");
            orderRequest.put("receipt", "plateful_" + System.currentTimeMillis());

            Order razorpayOrder = client.orders.create(orderRequest);
            return razorpayOrder.get("id");
        } catch (RazorpayException e) {
            log.error("Failed to create Razorpay order: {}", e.getMessage(), e);
            throw new IllegalStateException("Payment gateway is unavailable");
        }
    }

    /**
     * Verifies the Razorpay payment signature using HMAC SHA256.
     * Throws IllegalArgumentException if the signature is invalid.
     */
    public void verifyPaymentSignature(String razorpayOrderId, String razorpayPaymentId, String razorpaySignature) {
        ensureConfigured();
        try {
            String payload = razorpayOrderId + "|" + razorpayPaymentId;
            String expectedSignature = hmacSha256(payload, razorpayKeySecret);

            if (!MessageDigest.isEqual(
                    expectedSignature.getBytes(StandardCharsets.US_ASCII),
                    razorpaySignature.getBytes(StandardCharsets.US_ASCII))) {
                throw new IllegalArgumentException("Invalid payment signature");
            }
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            log.error("Signature verification error: {}", e.getMessage(), e);
            throw new RuntimeException("Signature verification failed");
        }
    }

    /** Get the public Razorpay key ID (needed by the frontend checkout modal). */
    public String getRazorpayKeyId() {
        return razorpayKeyId;
    }

    /** Verify X-Razorpay-Signature header for incoming Razorpay webhooks. */
    public void verifyWebhookSignature(String rawBody, String signatureHeader) {
        if (razorpayWebhookSecret == null || razorpayWebhookSecret.isBlank()) {
            throw new IllegalStateException("Razorpay webhook secret is not configured");
        }
        if (signatureHeader == null || signatureHeader.isBlank()) {
            throw new SecurityException("Missing Razorpay webhook signature");
        }
        try {
            String expected = hmacSha256(rawBody, razorpayWebhookSecret);
            if (!MessageDigest.isEqual(
                    expected.getBytes(StandardCharsets.US_ASCII),
                    signatureHeader.getBytes(StandardCharsets.US_ASCII))) {
                throw new SecurityException("Invalid Razorpay webhook signature");
            }
        } catch (SecurityException e) {
            throw e;
        } catch (Exception e) {
            log.error("Webhook signature verification error: {}", e.getMessage(), e);
            throw new RuntimeException("Webhook signature verification failed");
        }
    }

    private String hmacSha256(String data, String key) throws Exception {
        SecretKeySpec keySpec = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(keySpec);
        byte[] rawHmac = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(rawHmac);
    }

    private void ensureConfigured() {
        if (razorpayKeyId == null || razorpayKeyId.isBlank()
                || razorpayKeySecret == null || razorpayKeySecret.isBlank()) {
            throw new IllegalStateException("Payment gateway is not configured");
        }
    }
}
