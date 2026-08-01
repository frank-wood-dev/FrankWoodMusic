<?php
// stats.php — simple dashboard for daily_hits
// URL example: https://www.frankwoodmusic.com/stats.php?key=YOUR_KEY&site=frankwoodmusic.com

// ---------- CONFIG ----------
$DB_HOST = "localhost";
$DB_NAME = "kellyau0_websitestats";
$DB_USER = "kellyau0_websitestats";   // <-- your DB user (from Bluehost Users tab)
$DB_PASS = "USSGuamlph9#";

// Protect this page with a secret key (bookmark the URL with the key)
$ADMIN_KEY = "getthestats";

// Optional: default site if you only have one
$DEFAULT_SITE = "frankwoodmusic.com";

// ---------- AUTH ----------
$key = $_GET["key"] ?? "";
if (!hash_equals($ADMIN_KEY, $key)) {
  http_response_code(403);
  echo "Forbidden";
  exit;
}

// If JS is just checking validity, return quickly (no DB, no HTML)
if (isset($_GET["mode"]) && $_GET["mode"] === "check") {
  header("Content-Type: application/json; charset=utf-8");
  echo json_encode(["ok" => true]);
  exit;
}

// ---------- HELPERS ----------
function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, "UTF-8"); }
function nf($n) { return number_format((int)$n); }

// ---------- INPUT ----------
$site = trim($_GET["site"] ?? "");
if ($site === "") $site = $DEFAULT_SITE;

// ---------- DB CONNECT ----------
$conn = new mysqli($DB_HOST, $DB_USER, $DB_PASS, $DB_NAME);
if ($conn->connect_error) {
  http_response_code(500);
  echo "DB Connection failed";
  exit;
}
$conn->set_charset("utf8mb4");

// If you want to browse multiple sites, show list when site=all
if ($site === "all") {
  $sql = "SELECT DISTINCT site_name FROM daily_hits ORDER BY site_name";
  $res = $conn->query($sql);

  echo "<h2>Sites</h2><ul>";
  while ($row = $res->fetch_assoc()) {
    $sn = $row["site_name"];
    echo '<li><a href="stats.php?key=' . h($key) . '&site=' . h($sn) . '">' . h($sn) . "</a></li>";
  }
  echo "</ul>";
  $conn->close();
  exit;
}

// ---------- TOTALS (ALL TIME) ----------
$stmt = $conn->prepare("
  SELECT
    COALESCE(SUM(home_hits),0)      AS home_hits,
    COALESCE(SUM(about_hits),0)     AS about_hits,
    COALESCE(SUM(reels_hits),0)     AS reels_hits,
    COALESCE(SUM(licensing_hits),0) AS licensing_hits,
    COALESCE(SUM(contact_hits),0)   AS contact_hits
  FROM daily_hits
  WHERE site_name = ?
");
$stmt->bind_param("s", $site);
$stmt->execute();
$totals = $stmt->get_result()->fetch_assoc();
$stmt->close();

$grandTotal =
  $totals["home_hits"] + $totals["about_hits"] + $totals["reels_hits"] + $totals["licensing_hits"] + $totals["contact_hits"];

// ---------- LAST 30 DAYS ----------
$stmt = $conn->prepare("
  SELECT hit_date, home_hits, about_hits, reels_hits, licensing_hits, contact_hits
  FROM daily_hits
  WHERE site_name = ?
  ORDER BY hit_date DESC
  LIMIT 30
");
$stmt->bind_param("s", $site);
$stmt->execute();
$res30 = $stmt->get_result();
$stmt->close();

// ---------- LAST 7 DAYS TOTAL ----------
$stmt = $conn->prepare("
  SELECT
    hit_date,
    home_hits, about_hits, reels_hits, licensing_hits, contact_hits
  FROM daily_hits
  WHERE site_name = ?
  ORDER BY hit_date DESC
  LIMIT 30
");

$stmt->bind_param("s", $site);
$stmt->execute();
$wk = $stmt->get_result()->fetch_assoc();
$stmt->close();

$wkTotal =
  $wk["home_hits"] + $wk["about_hits"] + $wk["reels_hits"] + $wk["licensing_hits"] + $wk["contact_hits"];

$conn->close();

// ---------- RENDER ----------
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Site Stats</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, sans-serif; padding: 20px; }
    .row { display: flex; gap: 16px; flex-wrap: wrap; margin-bottom: 16px; }
    .card { border: 1px solid #ddd; border-radius: 12px; padding: 12px 14px; min-width: 220px; }
    .k { font-size: 12px; color: #666; text-transform: uppercase; letter-spacing: 0.08em; }
    .v { font-size: 22px; font-weight: 700; margin-top: 6px; }
    table { border-collapse: collapse; width: 100%; margin-top: 12px; }
    th, td { border: 1px solid #e5e5e5; padding: 8px 10px; text-align: right; }
    th:first-child, td:first-child { text-align: left; }
    th { background: #f7f7f7; }
    .muted { color:#666; font-size: 13px; }
    a { color: inherit; }
  </style>
</head>
<body>
  <h2>Stats: <?= h($site) ?></h2>
  <div class="muted">
    Bookmark: <code>stats.php?key=YOUR_KEY&site=<?= h($site) ?></code> |
    View all sites: <a href="stats.php?key=<?= h($key) ?>&site=all">sites list</a>
  </div>

  <div class="row">
    <div class="card"><div class="k">All-time total hits</div><div class="v"><?= nf($grandTotal) ?></div></div>
    <div class="card"><div class="k">Last 7 days total</div><div class="v"><?= nf($wkTotal) ?></div></div>
  </div>

  <div class="row">
    <div class="card"><div class="k">Home</div><div class="v"><?= nf($totals["home_hits"]) ?></div></div>
    <div class="card"><div class="k">About</div><div class="v"><?= nf($totals["about_hits"]) ?></div></div>
    <div class="card"><div class="k">Sync Reels</div><div class="v"><?= nf($totals["reels_hits"]) ?></div></div>
    <div class="card"><div class="k">Licensing</div><div class="v"><?= nf($totals["licensing_hits"]) ?></div></div>
    <div class="card"><div class="k">Contact</div><div class="v"><?= nf($totals["contact_hits"]) ?></div></div>
  </div>

  <h3>Last 30 days (by day)</h3>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Home</th>
        <th>About</th>
        <th>Reels</th>
        <th>Licensing</th>
        <th>Contact</th>
        <th>Total</th>
      </tr>
    </thead>
    <tbody>
      <?php while ($r = $res30->fetch_assoc()):
        $dayTotal = (int)$r["home_hits"] + (int)$r["about_hits"] + (int)$r["reels_hits"] + (int)$r["licensing_hits"] + (int)$r["contact_hits"];
      ?>
      <tr>
        <td><?= h(date("m/d/Y", strtotime($r["hit_date"]))) ?></td>
        <td><?= nf($r["home_hits"]) ?></td>
        <td><?= nf($r["about_hits"]) ?></td>
        <td><?= nf($r["reels_hits"]) ?></td>
        <td><?= nf($r["licensing_hits"]) ?></td>
        <td><?= nf($r["contact_hits"]) ?></td>
        <td><strong><?= nf($dayTotal) ?></strong></td>
      </tr>
      <?php endwhile; ?>
    </tbody>
  </table>
</body>
</html>
