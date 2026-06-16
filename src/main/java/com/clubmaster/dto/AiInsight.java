package com.clubmaster.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiInsight {
    private List<String> bestSellingDrinks;
    private List<String> lowStockPredictions;
    private List<String> slowMovingProducts;
    private String peakHours;
    private String revenueTrend;
    private String customerBehavior;
}
