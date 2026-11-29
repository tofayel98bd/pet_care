package com.petscare.repository;

import com.petscare.entity.Order;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Integer> {
    List<Order> findAllByOrderByIdDesc();

    Optional<Order> findByTransactionId(String transactionId);

    @Query("SELECT o FROM Order o WHERE o.customerId = :customerId AND (:cursor IS NULL OR o.id < :cursor) ORDER BY o.id DESC")
    List<Order> findCursorByCustomerId(@Param("customerId") Integer customerId, @Param("cursor") Integer cursor, Pageable pageable);
}
