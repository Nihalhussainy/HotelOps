package com.example.waiter.repository;

import com.example.waiter.model.DataModels.Outlet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface OutletRepository extends JpaRepository<Outlet, String> {
}
