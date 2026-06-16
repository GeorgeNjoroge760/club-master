package com.clubmaster.service;

import com.clubmaster.entity.LoyaltyPoints;
import com.clubmaster.entity.User;
import com.clubmaster.repository.LoyaltyPointsRepository;
import com.clubmaster.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class LoyaltyService {

    @Autowired
    private LoyaltyPointsRepository loyaltyPointsRepository;

    @Autowired
    private UserRepository userRepository;

    public Integer getTotalPoints(Integer userId) {
        Integer earned = loyaltyPointsRepository.getTotalEarnedPoints(userId);
        Integer redeemed = loyaltyPointsRepository.getTotalRedeemedPoints(userId);
        return (earned != null ? earned : 0) - (redeemed != null ? redeemed : 0);
    }

    public List<LoyaltyPoints> getPointsHistory(Integer userId) {
        return loyaltyPointsRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional
    public double redeemPoints(Integer userId, int pointsToRedeem) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Integer availablePoints = getTotalPoints(userId);
        if (pointsToRedeem > availablePoints) {
            throw new RuntimeException("Insufficient loyalty points");
        }

        double discountAmount = pointsToRedeem * 0.5;

        LoyaltyPoints redemption = LoyaltyPoints.builder()
                .user(user)
                .points(pointsToRedeem)
                .type("REDEEMED")
                .referenceType("DISCOUNT")
                .description("Redeemed " + pointsToRedeem + " points for KES " + String.format("%.2f", discountAmount) + " discount")
                .build();
        loyaltyPointsRepository.save(redemption);

        user.setLoyaltyPoints(user.getLoyaltyPoints() - pointsToRedeem);
        userRepository.save(user);

        return discountAmount;
    }
}
