package com.clubmaster.repository;

import com.clubmaster.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Integer> {
    List<OrderItem> findByOrderId(Integer orderId);
    
    @Query("SELECT oi.product.id, oi.product.name, SUM(oi.quantity) as totalSold " +
           "FROM OrderItem oi JOIN oi.order o WHERE o.status = 'Delivered' " +
           "GROUP BY oi.product.id, oi.product.name ORDER BY totalSold DESC")
    List<Object[]> findTopSellingProducts();
    
    @Query("SELECT oi.product.id, oi.product.name, SUM(oi.quantity) as totalSold " +
           "FROM OrderItem oi JOIN oi.order o WHERE o.status = 'Delivered' " +
           "GROUP BY oi.product.id, oi.product.name ORDER BY totalSold ASC")
    List<Object[]> findLeastSellingProducts();
    
    @Query("SELECT SUM(oi.quantity) FROM OrderItem oi JOIN oi.order o WHERE o.status = 'Delivered'")
    Long countTotalProductsSold();
}
