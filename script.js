// Maps OpenWeatherMap's icon code (e.g. "01d", "10n") to a sky-gradient class.
// First 2 digits = condition, last letter = day(d)/night(n).
function getSkyClass(iconCode) {
    if (!iconCode) return "";
    const condition = iconCode.slice(0, 2);
    const isDay = iconCode.endsWith("d");

    if (condition === "01") return isDay ? "weather-clear-day" : "weather-clear-night";
    if (["02", "03", "04"].includes(condition)) return "weather-clouds";
    if (["09", "10"].includes(condition)) return "weather-rain";
    if (condition === "11") return "weather-thunder";
    if (condition === "13") return "weather-snow";
    if (condition === "50") return "weather-mist";
    return isDay ? "weather-clear-day" : "weather-clear-night";
}

// function to fetch weather data based on city name
async function fetchWeatherData(city) {
    try {
        let data;

        if (navigator.onLine) {
            const response = await fetch(`index.php?q=${city}`);
            if (!response.ok) {
                throw new Error("Network error");
            }

            data = await response.json();

            if (data.error || !data[0]) {
                alert("City not found. Please check the spelling.");
                return;
            }

            localStorage.setItem(city, JSON.stringify(data));
        } else {
            data = JSON.parse(localStorage.getItem(city));
        }

        if (!data) {
            throw new Error("City data not found in localStorage.");
        }

        const cityElement = document.querySelector(".city");
        const temperatureElement = document.querySelector(".temp");
        const windSpeedElement = document.querySelector(".Wind-speed");
        const humidityElement = document.querySelector(".humidity");
        const pressureElement = document.querySelector(".pressure");
        const descriptionTextElement = document.querySelector(".description-text");
        const dateElement = document.querySelector(".date");
        const weatherIcon = document.querySelector(".weather_icon");
        const feelsLikeElement = document.querySelector(".feels-like-value");
        const uvElement = document.querySelector(".uv-index");

        const temperature = data[0].temperature;
        const wind = data[0].wind;
        const humidity = data[0].humidity;
        const pressure = data[0].pressure;

        // ---- Real data (from your API / database) ----
        cityElement.textContent = data[0].city;
        temperatureElement.textContent = `${Math.round(temperature)}°`;
        windSpeedElement.textContent = `${wind} km/h`;
        humidityElement.textContent = `${humidity}%`;
        pressureElement.textContent = `${pressure} hPa`;
        descriptionTextElement.textContent = data[0].weather_description;
        weatherIcon.src = `https://openweathermap.org/img/wn/${data[0].weather_icon}.png`;

        // Update background to reflect the real weather condition
        document.body.className = getSkyClass(data[0].weather_icon);

        const currentDate = new Date();
        dateElement.textContent = currentDate.toDateString();

        // ---- Estimated values (clearly labeled in the UI as "estimated") ----
        // "Feels like" — simple adjustment based on real humidity/wind, not fabricated from nothing
        const feelsLike = Math.round(temperature + (humidity - 50) / 12 - wind / 18);
        feelsLikeElement.textContent = `${feelsLike}°`;

        // UV index estimate — rough scale based on real temperature
        const uvEstimate = Math.min(11, Math.max(0, Math.round(temperature / 3)));
        uvElement.textContent = uvEstimate;

        // Hourly preview strip — variations around the real current temperature
        // (illustrative only, not live hour-by-hour forecast data)
        const hourOffsets = [0, -1, -2, 1, 2, -3];
        hourOffsets.forEach((offset, index) => {
            const hourTempElement = document.querySelector(`.hour-temp-${index}`);
            if (hourTempElement) {
                hourTempElement.textContent = `${Math.round(temperature + offset)}°`;
            }
        });

    } catch (err) {
        console.error(err);
        alert("Something went wrong fetching the weather. Please check your connection and try again.");
    }
}

// DOM elements for the search form
const formElement = document.querySelector("#searchButton");
const inputElement = document.querySelector(".city-input");

formElement.addEventListener("click", () => {
    const city = inputElement.value.trim();
    if (city !== "") {
        fetchWeatherData(city);
    } else {
        console.error("City name is empty.");
    }
});

// allow pressing Enter in the input field to search too
inputElement.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        formElement.click();
    }
});

fetchWeatherData("Solihull");