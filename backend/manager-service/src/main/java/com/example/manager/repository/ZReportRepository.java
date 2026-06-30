package com.example.manager.repository;

import com.example.manager.model.ManagerModels.ZReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ZReportRepository extends JpaRepository<ZReport, String> {
}
