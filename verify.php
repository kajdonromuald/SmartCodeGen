<?php
// Adatbázis kapcsolat
$servername_db = "localhost";
$username_db = "smartcodegen";
$password_db = "kiki2003131";
$dbname_db = "smartcodegen";
$port = "3306";

$conn = new mysqli($servername_db, $username_db, $password_db, $dbname_db, $port);

if ($conn->connect_error) {
    die("Kapcsolódási hiba: " . $conn->connect_error);
}

$message = "";

// Token lekérése az URL-ből
if (isset($_GET['token'])) {
    $token = $_GET['token'];

    // Felhasználó keresése a token alapján
    $sql = "SELECT id, verification_token_expiry, verification_token FROM users WHERE verification_token IS NOT NULL";
    $stmt = $conn->prepare($sql);
    
    if (!$stmt) {
        $message = "Adatbázis hiba: " . $conn->error;
    } else {
        $stmt->execute();
        $result = $stmt->get_result();

        $user_found = false;
        $user_id = null;
        $expiry = null;

        while ($row = $result->fetch_assoc()) {
            if (password_verify($token, $row['verification_token'])) {
                $user_found = true;
                $user_id = $row['id'];
                $expiry = $row['verification_token_expiry'];
                break;
            }
        }
        $stmt->close();
        
        if ($user_found) {
            // Ellenőrizze a token lejáratát
            if (strtotime($expiry) > time()) {
                // Frissíti a felhasználó státuszát
                $update_sql = "UPDATE users SET is_verified = 1, verification_token = NULL, verification_token_expiry = NULL WHERE id = ?";
                $update_stmt = $conn->prepare($update_sql);
                if ($update_stmt) {
                    $update_stmt->bind_param("i", $user_id);
                    if ($update_stmt->execute()) {
                        $message = "Az e-mail címe sikeresen megerősítve! Most már bejelentkezhet.";
                    } else {
                        $message = "Hiba történt a megerősítés során.";
                    }
                    $update_stmt->close();
                } else {
                    $message = "Adatbázis hiba: " . $conn->error;
                }
            } else {
                $message = "A megerősítő link lejárt. Kérjük, regisztráljon újra vagy kérjen új jelszót.";
            }
        } else {
            $message = "Érvénytelen megerősítő link.";
        }
    }
} else {
    $message = "Érvénytelen kérés.";
}

$conn->close();
?>

<!DOCTYPE html>
<html lang="hu">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>E-mail megerősítés</title>
    <link rel="stylesheet" href="css/styles.css">
      <link rel="icon" type="image/x-icon" href="/images/smartcodegenfav.png">
</head>
<body class="auth-page">
    <div class="wrapper">
        <h1>Megerősítés</h1>
        <p class="message"><?php echo htmlspecialchars($message); ?></p>
        <p><a href="login.php">Vissza a bejelentkezéshez</a></p>
    </div>
    <div class="welcome-text">Megerősítés</div>
</body>
</html>