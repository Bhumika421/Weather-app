<?php
// Establish database connection
$serverName = "localhost";
$userName = "root";
$password = "";
$conn = mysqli_connect($serverName, $userName, $password);
if ($conn) {
    // Connection successful
    // echo"conn success";
} else {
    // Failed to connect
    die("could not connect");
}

// Create database if not exists
$createDatabase = "CREATE DATABASE IF NOT EXISTS prototype2";
if (mysqli_query($conn, $createDatabase)) {
    // Database created or already exists
} else {
    // Failed to create database
    echo "Failed to create database";
}

mysqli_select_db($conn, 'prototype2');

$createTable = "CREATE TABLE IF NOT EXISTS weather1 (
city VARCHAR(255),
temperature decimal(10,2),
humidity decimal(10,2),
wind decimal(10,2),
pressure decimal(10,2),
weather_description varchar(50),
weather_icon varchar(255),
date datetime
)";
if (mysqli_query($conn, $createTable)) {
    // Table created or already exists
    // echo"table created";
} else {
    // Failed to create table
    echo "Failed to create table";
}

$city = " ";
if (isset($_GET['q'])) {
    $city = $_GET['q'];
} else {
    $city = "Kathmandu";
}

// Check if we already have a recent record for this city
$stmt = mysqli_prepare($conn, "SELECT * FROM weather1 WHERE city = ? ORDER BY `date` DESC");
mysqli_stmt_bind_param($stmt, "s", $city);
mysqli_stmt_execute($stmt);
$result = mysqli_stmt_get_result($stmt);
$row = mysqli_fetch_assoc($result);
$currentTime = time();

if ($row === null) {
    // No record exists yet for this city — force a fresh API fetch
    $needsUpdate = true;
} else {
    $lastUpdated = strtotime($row['date']);
    $needsUpdate = ($currentTime - $lastUpdated >= 7200);
}

if ($needsUpdate) {
    $apiKey = "15fdfc94782dde2780bd8e975af17a16";
    $url = "https://api.openweathermap.org/data/2.5/weather?q=" . $city . "&units=metric&appid=" . $apiKey;
    $response = file_get_contents($url);
    $data = json_decode($response, true);

    if (!isset($data['main'])) {
        echo json_encode(["error" => "City not found"]);
        exit;
    }

    $temperature = $data['main']['temp'];
    $humidity = $data['main']['humidity'];
    $wind = $data['wind']['speed'];
    $pressure = $data['main']['pressure'];
    $weather_description = $data['weather'][0]['description'];
    $weatherIcon = $data['weather'][0]['icon'];
    $date = date('Y-m-d H:i:s', $data['dt']);

    $insertStmt = mysqli_prepare($conn, "INSERT INTO weather1 (city, temperature, humidity, wind, pressure, weather_description, weather_icon, date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    mysqli_stmt_bind_param($insertStmt, "sdddssss", $city, $temperature, $humidity, $wind, $pressure, $weather_description, $weatherIcon, $date);

    if (mysqli_stmt_execute($insertStmt)) {
        // echo "Data inserted Successfully";
    } else {
        echo "Failed to insert data";
    }
} // <-- closes if ($needsUpdate)

// Fetch data from database (re-run the same query fresh, using a prepared statement)
$finalStmt = mysqli_prepare($conn, "SELECT * FROM weather1 WHERE city = ? ORDER BY `date` DESC");
mysqli_stmt_bind_param($finalStmt, "s", $city);
mysqli_stmt_execute($finalStmt);
$finalResult = mysqli_stmt_get_result($finalStmt);

$rows = [];
while ($row = mysqli_fetch_assoc($finalResult)) {
    $rows[] = $row;
}

// Encode fetched data to JSON and send as response
$json_data = json_encode($rows);
header('Content-Type: application/json');
echo $json_data;
?>