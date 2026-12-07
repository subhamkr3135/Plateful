package com.plateful.repository;

import com.plateful.model.entity.Rating;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface RatingRepository extends JpaRepository<Rating, UUID> {
    Optional<Rating> findByOrderId(UUID orderId);
    List<Rating> findByVendorId(UUID vendorId);
    boolean existsByOrderId(UUID orderId);

    @Query("SELECT r FROM Rating r JOIN FETCH r.user WHERE r.vendor.id = :vendorId ORDER BY r.createdAt DESC")
    List<Rating> findByVendorIdWithUser(@Param("vendorId") UUID vendorId);

    @Query("SELECT r.order.id FROM Rating r WHERE r.user.id = :userId")
    Set<UUID> findRatedOrderIdsByUserId(@Param("userId") UUID userId);
}
