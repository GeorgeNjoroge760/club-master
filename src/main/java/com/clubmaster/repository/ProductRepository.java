package com.clubmaster.repository;

import com.clubmaster.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Integer> {
    List<Product> findByCategoryId(Integer categoryId);
    List<Product> findByNameContainingIgnoreCase(String name);
    List<Product> findByIsAvailableTrue();
    
    @Query("SELECT p FROM Product p WHERE p.stockQuantity <= p.minStockLevel")
    List<Product> findLowStockProducts();
    
    @Query("SELECT p FROM Product p WHERE p.stockQuantity = 0")
    List<Product> findOutOfStockProducts();
    
    @Query("SELECT p FROM Product p ORDER BY p.stockQuantity ASC")
    List<Product> findAllOrderByStockAsc();
    
    @Query("SELECT p FROM Product p WHERE p.isAvailable = true AND p.stockQuantity > 0")
    List<Product> findAvailableProducts();
}
