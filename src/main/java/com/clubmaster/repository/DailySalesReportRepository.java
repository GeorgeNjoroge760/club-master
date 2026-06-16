package com.clubmaster.repository;

import com.clubmaster.entity.DailySalesReport;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DailySalesReportRepository extends JpaRepository<DailySalesReport, Integer> {
    Optional<DailySalesReport> findByReportDate(LocalDate reportDate);
    Optional<DailySalesReport> findByReportNumber(String reportNumber);
    List<DailySalesReport> findAllByOrderByReportDateDesc();
}
