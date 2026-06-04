package com.plateful.controller;

import com.plateful.dto.order.OrderResponse;
import com.plateful.model.entity.Vendor;
import com.plateful.repository.VendorRepository;
import com.plateful.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
public class AdminController {

    private final VendorRepository vendorRepository;
    private final OrderService orderService;

    /** Admin — list all vendors (verified and unverified) */
    @GetMapping("/vendors")
    public ResponseEntity<List<Vendor>> getAllVendors() {
        return ResponseEntity.ok(vendorRepository.findAll());
    }

    /** Admin — list unverified vendors */
    @GetMapping("/vendors/unverified")
    public ResponseEntity<List<Vendor>> getUnverifiedVendors() {
        return ResponseEntity.ok(vendorRepository.findByVerifiedFalse());
    }

    /**
     * Admin — verify a vendor.
     * Frontend calls PUT /admin/vendors/{id}/verify so we use @PutMapping.
     */
    @PutMapping("/vendors/{id}/verify")
    public ResponseEntity<Vendor> verifyVendor(@PathVariable UUID id) {
        Vendor vendor = vendorRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Vendor not found"));
        vendor.setVerified(true);
        return ResponseEntity.ok(vendorRepository.save(vendor));
    }

    /** Admin — all orders across the platform */
    @GetMapping("/orders")
    public ResponseEntity<List<OrderResponse>> getAllOrders() {
        return ResponseEntity.ok(orderService.getAllOrders());
    }

    /** Admin — global analytics */
    @GetMapping("/analytics")
    public ResponseEntity<List<com.plateful.dto.VendorAnalyticsDTO>> getAllAnalytics() {
        return ResponseEntity.ok(orderService.getAllAnalytics());
    }
}
