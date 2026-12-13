
package org.example.qr.controller;

import jakarta.validation.Valid;
import org.example.qr.dto.*;
import org.example.qr.model.*;
import org.example.qr.repo.IdentityRecordRepository;
import org.example.qr.service.QrCodeService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api")
public class RecordController {

    private final IdentityRecordRepository repository;
    private final QrCodeService qrService;
    private final String baseUrl;

    public RecordController(
            IdentityRecordRepository repository,
            QrCodeService qrService,
            @Value("${app.public-base-url}") String baseUrl) {
        this.repository = repository;
        this.qrService = qrService;
        this.baseUrl = baseUrl.replaceAll("/+$", "");
    }

    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("OK");
    }

    @GetMapping("/admin/records")
    public List<RecordResponse> list() {
        return repository.findAll().stream()
            .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
            .map(r -> RecordResponse.from(r, baseUrl))
            .toList();
    }

    @PostMapping("/admin/records")
    public ResponseEntity<RecordResponse> create(
            @Valid @RequestBody CreateRecordRequest request) {

        if (repository.existsByDocumentNumber(request.documentNumber().trim())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT, "Passport number already exists"
            );
        }

        IdentityRecord r = new IdentityRecord();
        r.setName(request.name().trim());
        r.setSurname(request.surname().trim());
        r.setDateOfIssue(request.dateOfIssue());
        r.setDocumentNumber(request.documentNumber().trim());
        r.setPassportCountry(request.passportCountry().trim());
        r.setVisaCategory(request.visaCategory().trim());
        r.setVisaSubCategory(request.visaSubCategory().trim());
        r.setApplicationType(request.applicationType().trim());
        r.setStayingFacility(request.stayingFacility().trim());
        r.setVisaStartDate(request.visaStartDate());
        r.setVisaEndDate(request.visaEndDate());
        r.setVisaDuration(request.visaDuration());

        return ResponseEntity.status(HttpStatus.CREATED)
            .body(RecordResponse.from(repository.save(r), baseUrl));
    }

    @PostMapping(
        value = "/admin/records/{id}/photo",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public RecordResponse uploadPhoto(
            @PathVariable Long id,
            @RequestParam("photo") MultipartFile photo) {

        IdentityRecord r = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Record not found"
            ));

        if (photo == null || photo.isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Please select a photo"
            );
        }

        if (photo.getSize() > 5 * 1024 * 1024) {
            throw new ResponseStatusException(
                HttpStatus.PAYLOAD_TOO_LARGE, "Photo must not exceed 5 MB"
            );
        }

        String contentType = photo.getContentType();

        if (contentType == null ||
            !List.of("image/jpeg", "image/png", "image/webp")
                .contains(contentType.toLowerCase())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Only JPEG, PNG, and WebP images are allowed"
            );
        }

        try {
            r.setPhotoData(photo.getBytes());
            r.setPhotoContentType(contentType.toLowerCase());
            return RecordResponse.from(repository.save(r), baseUrl);
        } catch (IOException e) {
            throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR, "Could not read uploaded photo"
            );
        }
    }

    @GetMapping("/public/photo/{token}")
    public ResponseEntity<byte[]> getPhoto(@PathVariable String token) {

        IdentityRecord r = repository.findByVerificationToken(token)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "No matching record"
            ));

        if (r.getPhotoData() == null || r.getPhotoContentType() == null) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND, "No photo available"
            );
        }

        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(r.getPhotoContentType()))
            .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
            .body(r.getPhotoData());
    }

    @GetMapping(
        value = "/admin/records/{id}/qr",
        produces = MediaType.IMAGE_PNG_VALUE
    )
    public ResponseEntity<byte[]> qr(@PathVariable Long id) {

        IdentityRecord r = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Record not found"
            ));

        byte[] png = qrService.createPng(
            baseUrl + "/verify/" + r.getVerificationToken()
        );

        return ResponseEntity.ok()
            .contentType(MediaType.IMAGE_PNG)
            .header(
                HttpHeaders.CONTENT_DISPOSITION,
                "inline; filename=record-" + id + ".png"
            )
            .body(png);
    }

    @PatchMapping("/admin/records/{id}/status")
    public RecordResponse updateStatus(
            @PathVariable Long id,
            @RequestParam RecordStatus status) {

        IdentityRecord r = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Record not found"
            ));

        r.setStatus(status);
        return RecordResponse.from(repository.save(r), baseUrl);
    }

    @DeleteMapping("/admin/records/{id}")
    public ResponseEntity<Void> deleteRecord(@PathVariable Long id) {

        IdentityRecord record = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Record not found"
            ));

        repository.delete(record);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/public/verify/{token}")
    public PublicRecordResponse verify(@PathVariable String token) {

        IdentityRecord r = repository.findByVerificationToken(token)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "No matching record"
            ));

        return PublicRecordResponse.from(r, baseUrl);
    }
}
