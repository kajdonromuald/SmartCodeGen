<?php
// Hibák megjelenítése
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// PHPMailer fájlok beillesztése
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;
require_once $_SERVER['DOCUMENT_ROOT'] . '/vendor/autoload.php';

$servername_db = "localhost";
$username_db = "smartcodegen";
$password_db = "kiki2003131";
$dbname_db = "smartcodegen";
$port = "3306";

// Kapcsolat létrehozása
$conn = new mysqli($servername_db, $username_db, $password_db, $dbname_db, $port);

// Kapcsolat ellenőrzése
if ($conn->connect_error) {
    die("Kapcsolódási hiba: " . $conn->connect_error);
}

$success_message = "";
$error_message = "";

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    // Bemeneti adatok tisztítása
    $username = trim($_POST['username'] ?? '');
    $email = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';
    $repeat_password = $_POST['repeat_password'] ?? '';

    // Szerveroldali validáció a hibák elkerülése érdekében
    if (empty($username) || empty($email) || empty($password) || empty($repeat_password)) {
        $error_message = "Minden mező kitöltése kötelező!";
    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $error_message = "Érvénytelen e-mail cím formátum.";
    } elseif (strlen($password) < 6) {
        $error_message = "A jelszónak legalább 6 karakter hosszúnak kell lennie.";
    } elseif ($password !== $repeat_password) {
        $error_message = "A jelszavak nem egyeznek.";
    } else {
        // Ellenőrizzük, hogy az email már regisztrálva van-e (prepared statement)
        $sql = "SELECT id FROM users WHERE email = ?";
        $stmt = $conn->prepare($sql);
        
        // Ellenőrzés, ha a prepare sikertelen
        if (!$stmt) {
            $error_message = "Adatbázis hiba: " . $conn->error;
        } else {
            $stmt->bind_param("s", $email);
            $stmt->execute();
            $stmt->store_result();
    
            if ($stmt->num_rows > 0) {
                $error_message = "Ez az email már regisztrálva van a rendszerben.";
            } else {
                $stmt->close();
    
                // Jelszó hashelése
                $hashed_password = password_hash($password, PASSWORD_DEFAULT);
    
                // Adat beszúrása az adatbázisba (prepared statement)
                $sql = "INSERT INTO users (username, email, password) VALUES (?, ?, ?)";
                $stmt = $conn->prepare($sql);
    
                // Ellenőrzés, ha a prepare sikertelen
                if (!$stmt) {
                    $error_message = "Adatbázis hiba: " . $conn->error;
                } else {
                    $stmt->bind_param("sss", $username, $email, $hashed_password);
    
                    if ($stmt->execute()) {
                        // Sikeres adatbázis beszúrás után token generálása és e-mail küldése
                        $user_id = $conn->insert_id;
                        $token = bin2hex(random_bytes(32));
                        $hashed_token = password_hash($token, PASSWORD_DEFAULT);
                        $expiry = date("Y-m-d H:i:s", time() + 3600); // 1 óra

                        // A token és lejárati idő mentése az adatbázisba
                        // Fontos: Ehhez a users táblában létre kell hoznod a 'verification_token' (VARCHAR) és 'verification_token_expiry' (DATETIME) oszlopokat!
                        $sql = "UPDATE users SET verification_token = ?, verification_token_expiry = ? WHERE id = ?";
                        $stmt_token = $conn->prepare($sql);
                        if ($stmt_token) {
                            $stmt_token->bind_param("ssi", $hashed_token, $expiry, $user_id);
                            $stmt_token->execute();
                            $stmt_token->close();
                        }

                        // E-mail küldése
                        $mail = new PHPMailer(true);

                        try {
                            // SMTP beállítások a nethely.hu-hoz
                            $mail->isSMTP();
                            $mail->Host = 'mail.nethely.hu'; 
                            $mail->SMTPAuth = true;
                            $mail->Username = 'SmartCodeGen@smartcodegen.szakdolgozat.net'; 
                            $mail->Password = 'kiki32'; // ITT CSERÉLD LE A JELSZAVADRA!
                            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
                            $mail->Port = 587;
                            $mail->CharSet = 'UTF-8';

                            // Címzettek
                            $mail->setFrom('SmartCodeGen@smartcodegen.szakdolgozat.net', 'SmartCodeGen');
                            $mail->addAddress($email);

                            // E-mail tartalom
                            $mail->isHTML(true);
                            $mail->Subject = 'Sikeres regisztráció - SmartCodeGen';
                            
                            $verification_link = "http://smartcodegen.szakdolgozat.net/verify.php?token=" . urlencode($token);

                            $mail->Body = '
                            <!DOCTYPE html>
                            <html lang="hu">
                            <head>
                                <meta charset="UTF-8">
                                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                                <title>E-mail megerősítés</title>
                                <style>
                                    body { font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 0; }
                                    .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
                                    .header { background-color: #8672FF; color: #ffffff; text-align: center; padding: 20px; font-size: 24px; font-weight: bold; }
                                    .content { padding: 20px; color: #333333; line-height: 1.6; }
                                    .button-container { text-align: center; margin-top: 30px; margin-bottom: 30px; }
                                    .button { display: inline-block; background-color: #8672FF; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px; }
                                    .footer { background-color: #f4f4f4; color: #666666; text-align: center; padding: 20px; font-size: 12px; }
                                    .footer a { color: #8672FF; text-decoration: none; }
                                    .disclaimer { font-size: 10px; color: #999999; margin-top: 20px; }
                                </style>
                            </head>
                            <body>
                                <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin: auto; width: 100%; max-width: 600px;">
                                    <tr>
                                        <td align="center" style="padding: 0;">
                                            <div class="container">
                                                <div class="header">SmartCodeGen</div>
                                                <div class="content">
                                                    <h1>Köszönjük a regisztrációt!</h1>
                                                    <p>Kedves ' . htmlspecialchars($username) . '!</p>
                                                    <p>Köszönjük, hogy regisztrált a SmartCodeGen rendszerébe. Kérjük, kattintson az alábbi gombra az e-mail cím megerősítéséhez:</p>
                                                    <div class="button-container">
                                                        <a href="' . $verification_link . '" class="button" style="background-color: #8672FF; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px; display: inline-block;">E-mail megerősítése</a>
                                                    </div>
                                                    <p>A link 1 órán belül érvényes.</p>
                                                    <p>Ha nem Ön regisztrált, kérjük, hagyja figyelmen kívül ezt az e-mailt.</p>
                                                </div>
                                                <div class="footer">
                                                    <p>&copy; ' . date("Y") . ' SmartCodeGen. Minden jog fenntartva.</p>
                                                    <p class="disclaimer">Ez egy automatikusan generált e-mail, kérjük, ne válaszoljon rá.</p>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                </table>
                            </body>
                            </html>
                            ';
                            $mail->send();
                            $success_message = "Sikeres regisztráció! Kérlek, ellenőrizd az e-mail fiókodat a regisztráció befejezéséhez.";
                        } catch (Exception $e) {
                            // Hiba esetén is a sikeres regisztráció üzenet jelenik meg, de a hiba a szerveroldali logokban látszik
                            $error_message = "Sikeres regisztráció, de az e-mail küldése sikertelen volt. Kérlek, próbáld meg később újra.";
                        }
                    } else {
                        $error_message = "Hiba történt: " . $stmt->error;
                    }
                }
            }
        }
        if ($stmt) {
            $stmt->close();
        }
    }
}
$conn->close();
?>

<!DOCTYPE html>
<html lang="hu">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Regisztráció</title>
    <link rel="stylesheet" href="css/styles.css">
      <link rel="icon" type="image/x-icon" href="/images/smartcodegenfav.png">
</head>
<body class="auth-page">
    <div class="wrapper">
        <h1>Regisztráció</h1>
        <form id="form" action="signup.php" method="POST">
            <div>
                <label for="username-input">
                    <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#e8eaed">
                        <path d="M480-480q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 66-47 113t-113 47ZM160-160v-112q0-34 17.5-62.5T224-378q62-31 126-46.5T480-440q66 0 130 15.5T736-378q29 15 46.5 43.5T800-272v112H160Z"/>
                    </svg>
                </label>
                <input type="text" name="username" id="username-input" placeholder="Felhasználónév" required>
            </div>
            <div>
                <label for="email-input">
                    <span>@</span>
                </label>
                <input type="email" name="email" id="email-input" placeholder="Email" required>
            </div>
            <div>
                <label for="password-input">
                    <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#e8eaed"><path d="M240-80q-33 0-56.5-23.5T160-160v-400q0-33 23.5-56.5T240-640h40v-80q0-83 58.5-141.5T480-920q83 0 141.5 58.5T680-720v80h40q33 0 56.5 23.5T800-560v400q0 33-23.5 56.5T720-80H240Zm240-200q33 0 56.5-23.5T560-360q0-33-23.5-56.5T480-440q-33 0-56.5 23.5T400-360q0 33 23.5 56.5T480-280ZM360-640h240v-80q0-50-35-85t-85-35q-50 0-85 35t-35 85v80Z"/></svg>
                </label>
                <input type="password" name="password" id="password-input" placeholder="Jelszó" required>
            </div>
            <div>
                <label for="repeat-password">
                    <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#e8eaed"><path d="M240-80q-33 0-56.5-23.5T160-160v-400q0-33 23.5-56.5T240-640h40v-80q0-83 58.5-141.5T480-920q83 0 141.5 58.5T680-720v80h40q33 0 56.5 23.5T800-560v400q0 33-23.5 56.5T720-80H240Zm240-200q33 0 56.5-23.5T560-360q0-33-23.5-56.5T480-440q-33 0-56.5 23.5T400-360q0 33 23.5 56.5T480-280ZM360-640h240v-80q0-50-35-85t-85-35q-50 0-85 35t-35 85v80Z"/></svg>
                </label>
                <input type="password" name="repeat_password" id="repeat-password-input" placeholder="Jelszó ismét" required>
            </div>
            <button type="submit">Regisztráció</button>
        </form>
        <?php if (!empty($success_message)): ?>
            <p class="success-message"><?php echo htmlspecialchars($success_message); ?></p>
        <?php endif; ?>
        <?php if (!empty($error_message)): ?>
            <p class="error-message"><?php echo htmlspecialchars($error_message); ?></p>
        <?php endif; ?>
        <p>Már van fiókja? <a href="login.php">Bejelentkezés</a></p>
    </div>
    <div class="welcome-text">Üdvözöljük!</div>
</body>
</html>