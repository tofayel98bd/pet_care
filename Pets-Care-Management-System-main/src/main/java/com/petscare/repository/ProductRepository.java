package com.petscare.repository;

import com.petscare.entity.Product;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Integer> {
    List<Product> findAllByOrderByIdDesc();

    @Query("SELECT p FROM Product p WHERE (:category IS NULL OR p.category = :category) AND (:cursor IS NULL OR p.id < :cursor) ORDER BY p.id DESC")
    List<Product> findCursor(@Param("category") String category, @Param("cursor") Integer cursor, Pageable pageable);
}
