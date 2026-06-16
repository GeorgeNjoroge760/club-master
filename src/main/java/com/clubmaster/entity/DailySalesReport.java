package com.clubmaster.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "daily_sales_reports")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DailySalesReport {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "report_number", nullable = false, unique = true)
    private String reportNumber;

    @Column(name = "report_date", nullable = false)
    private LocalDate reportDate;

    @Column(name = "total_sales")
    private Integer totalSales;

    @Column(name = "total_revenue")
    private Double totalRevenue;

    @Column(name = "total_orders")
    private Integer totalOrders;

    @Column(name = "completed_orders")
    private Integer completedOrders;

    @Column(name = "cancelled_orders")
    private Integer cancelledOrders;

    @Column(name = "products_sold")
    private Integer productsSold;

    @Column(name = "top_products", columnDefinition = "TEXT")
    private String topProducts;

    @Column(name = "payment_breakdown", columnDefinition = "TEXT")
    private String paymentBreakdown;

    @Column(name = "revenue_summary", columnDefinition = "TEXT")
    private String revenueSummary;

    @Column(name = "inventory_changes", columnDefinition = "TEXT")
    private String inventoryChanges;

    @Column(name = "pdf_url")
    private String pdfUrl;

    @Column(name = "is_archived", columnDefinition = "BOOLEAN DEFAULT FALSE")
    private Boolean isArchived = false;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
