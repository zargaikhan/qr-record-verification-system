
package org.example.qr.model;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "identity_records", indexes = {
    @Index(name = "idx_record_verification_token", columnList = "verificationToken", unique = true)
})
public class IdentityRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 100)
    private String surname;

    @Column(nullable = false)
    private LocalDate dateOfIssue;

    @Column(nullable = false, length = 80, unique = true)
    private String documentNumber;

    @Column(length = 80)
    private String passportCountry;

    @Column(length = 100)
    private String visaCategory;

    @Column(length = 100)
    private String visaSubCategory;

    @Column(length = 100)
    private String applicationType;

    @Column(length = 100)
    private String stayingFacility;

    private LocalDate visaStartDate;
    private LocalDate visaEndDate;

    private Integer visaDuration;

    @Column(columnDefinition = "bytea")
    private byte[] photoData;

    @Column(length = 100)
    private String photoContentType;

    @Column(nullable = false, unique = true, updatable = false, length = 36)
    private String verificationToken;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RecordStatus status = RecordStatus.VALID;

    @Column(nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @PrePersist
    void beforeInsert() {
        if (verificationToken == null)
            verificationToken = UUID.randomUUID().toString();
        if (createdAt == null)
            createdAt = OffsetDateTime.now();
        if (status == null)
            status = RecordStatus.VALID;
    }

    public Long getId() { return id; }

    public String getName() { return name; }
    public void setName(String v) { name = v; }

    public String getSurname() { return surname; }
    public void setSurname(String v) { surname = v; }

    public LocalDate getDateOfIssue() { return dateOfIssue; }
    public void setDateOfIssue(LocalDate v) { dateOfIssue = v; }

    public String getDocumentNumber() { return documentNumber; }
    public void setDocumentNumber(String v) { documentNumber = v; }

    public String getPassportCountry() { return passportCountry; }
    public void setPassportCountry(String v) { passportCountry = v; }

    public String getVisaCategory() { return visaCategory; }
    public void setVisaCategory(String v) { visaCategory = v; }

    public String getVisaSubCategory() { return visaSubCategory; }
    public void setVisaSubCategory(String v) { visaSubCategory = v; }

    public String getApplicationType() { return applicationType; }
    public void setApplicationType(String v) { applicationType = v; }

    public String getStayingFacility() { return stayingFacility; }
    public void setStayingFacility(String v) { stayingFacility = v; }

    public LocalDate getVisaStartDate() { return visaStartDate; }
    public void setVisaStartDate(LocalDate v) { visaStartDate = v; }

    public LocalDate getVisaEndDate() { return visaEndDate; }
    public void setVisaEndDate(LocalDate v) { visaEndDate = v; }

    public Integer getVisaDuration() { return visaDuration; }
    public void setVisaDuration(Integer v) { visaDuration = v; }

    public byte[] getPhotoData() { return photoData; }
    public void setPhotoData(byte[] v) { photoData = v; }

    public String getPhotoContentType() { return photoContentType; }
    public void setPhotoContentType(String v) { photoContentType = v; }

    public String getVerificationToken() { return verificationToken; }

    public RecordStatus getStatus() { return status; }
    public void setStatus(RecordStatus v) { status = v; }

    public OffsetDateTime getCreatedAt() { return createdAt; }
}
