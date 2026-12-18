
package com.sunshare.installation;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InstallationRepository
        extends JpaRepository<Installation, Long> {

    List<Installation> findByUserId(Long userId);
}
