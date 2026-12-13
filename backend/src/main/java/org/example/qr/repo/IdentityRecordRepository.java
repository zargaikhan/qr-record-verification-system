package org.example.qr.repo;
import org.example.qr.model.IdentityRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
public interface IdentityRecordRepository extends JpaRepository<IdentityRecord, Long> {
    Optional<IdentityRecord> findByVerificationToken(String token);
    boolean existsByDocumentNumber(String documentNumber);
}
