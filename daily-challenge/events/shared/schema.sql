CREATE TABLE IF NOT EXISTS tip_custom_event_state (
 root_id VARCHAR(40) NOT NULL PRIMARY KEY,
 state_json LONGTEXT NOT NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS tip_custom_event_route (
 id VARCHAR(40) NOT NULL PRIMARY KEY,
 root_id VARCHAR(40) NOT NULL,
 FOREIGN KEY (root_id) REFERENCES tip_custom_event_state(root_id) ON DELETE CASCADE
) ENGINE=InnoDB;
