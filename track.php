<?php
// track.php

require_once __DIR__ . '/config.local.php';

$servername = "localhost";

$dbname = $DB_NAME;
$username = $DB_USER;
$password = $DB_PASS;

$allowed = [
  "home"      => "home_hits",
  "about"     => "about_hits",
  "reels"     => "reels_hits",
  "licensing" => "licensing_hits",
  "contact"   => "contact_hits",
];

$site    = isset($_REQUEST["site"]) ? trim($_REQUEST["site"]) : "";
$section = isset($_REQUEST["section"]) ? trim($_REQUEST["section"]) : "";

if ($site === "" || !isset($allowed[$section])) {
  http_response_code(400);
  exit;
}

$col   = $allowed[$section];
$today = date("Y-m-d");

$conn = new mysqli($servername, $username, $password, $dbname);
if ($conn->connect_error) {
  http_response_code(500);
  exit;
}

$sql = "INSERT INTO daily_hits (site_name, hit_date, $col)
        VALUES (?, ?, 1)
        ON DUPLICATE KEY UPDATE $col = $col + 1";

$stmt = $conn->prepare($sql);
if (!$stmt) {
  http_response_code(500);
  exit;
}

$stmt->bind_param("ss", $site, $today);
$stmt->execute();

$stmt->close();
$conn->close();

http_response_code(204);
exit;
