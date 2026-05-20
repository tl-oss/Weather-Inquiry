const weatherCodes = {
    0: { icon: '☀️', desc: '晴朗' },
    1: { icon: '🌤️', desc: '大部晴朗' },
    2: { icon: '⛅', desc: '局部多云' },
    3: { icon: '☁️', desc: '阴天' },
    45: { icon: '🌫️', desc: '有雾' },
    48: { icon: '🌫️', desc: '雾凇' },
    51: { icon: '🌦️', desc: '小毛毛雨' },
    53: { icon: '🌦️', desc: '中毛毛雨' },
    55: { icon: '🌧️', desc: '大毛毛雨' },
    56: { icon: '🌧️', desc: '冻毛毛雨' },
    57: { icon: '🌧️', desc: '强冻毛毛雨' },
    61: { icon: '🌧️', desc: '小雨' },
    63: { icon: '🌧️', desc: '中雨' },
    65: { icon: '🌧️', desc: '大雨' },
    66: { icon: '🌧️', desc: '小冻雨' },
    67: { icon: '🌧️', desc: '大冻雨' },
    71: { icon: '🌨️', desc: '小雪' },
    73: { icon: '🌨️', desc: '中雪' },
    75: { icon: '❄️', desc: '大雪' },
    77: { icon: '🌨️', desc: '雪粒' },
    80: { icon: '🌦️', desc: '小阵雨' },
    81: { icon: '🌦️', desc: '中阵雨' },
    82: { icon: '⛈️', desc: '强阵雨' },
    85: { icon: '🌨️', desc: '小阵雪' },
    86: { icon: '🌨️', desc: '大阵雪' },
    95: { icon: '⛈️', desc: '雷暴' },
    96: { icon: '⛈️', desc: '雷暴伴小冰雹' },
    99: { icon: '⛈️', desc: '雷暴伴大冰雹' }
};

function getWeatherInfo(code) {
    return weatherCodes[code] || { icon: '❓', desc: '未知' };
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
    return date.toLocaleDateString('zh-CN', options);
}

function formatForecastDate(dateStr) {
    const date = new Date(dateStr);
    const options = { month: 'short', day: 'numeric', weekday: 'short' };
    return date.toLocaleDateString('zh-CN', options);
}

async function getCityCoordinates(cityName) {
    const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=zh&format=json`
    );
    
    if (!response.ok) {
        throw new Error('网络请求失败');
    }
    
    const data = await response.json();
    
    if (!data.results || data.results.length === 0) {
        throw new Error('未找到该城市，请检查城市名称是否正确');
    }
    
    return data.results[0];
}

async function getWeatherData(latitude, longitude) {
    const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4`
    );
    
    if (!response.ok) {
        throw new Error('获取天气数据失败');
    }
    
    return await response.json();
}

function showLoading() {
    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('error').classList.add('hidden');
    document.getElementById('weatherContainer').classList.add('hidden');
}

function hideLoading() {
    document.getElementById('loading').classList.add('hidden');
}

function showError(message) {
    const errorElement = document.getElementById('error');
    const errorMessage = document.getElementById('errorMessage');
    errorMessage.textContent = message;
    errorElement.classList.remove('hidden');
    document.getElementById('weatherContainer').classList.add('hidden');
}

function displayWeather(cityData, weatherData) {
    document.getElementById('cityName').textContent = `${cityData.name}${cityData.country ? ', ' + cityData.country : ''}`;
    document.getElementById('currentDate').textContent = formatDate(new Date());
    
    const current = weatherData.current;
    const weatherInfo = getWeatherInfo(current.weather_code);
    
    document.getElementById('currentTemp').textContent = Math.round(current.temperature_2m);
    document.getElementById('weatherIcon').textContent = weatherInfo.icon;
    document.getElementById('weatherDesc').textContent = weatherInfo.desc;
    document.getElementById('feelsLike').textContent = `${Math.round(current.apparent_temperature)}°C`;
    document.getElementById('humidity').textContent = `${current.relative_humidity_2m}%`;
    document.getElementById('windSpeed').textContent = `${current.wind_speed_10m} km/h`;
    
    const forecastContainer = document.getElementById('forecastContainer');
    forecastContainer.innerHTML = '';
    
    const daily = weatherData.daily;
    for (let i = 1; i <= 3; i++) {
        const forecastWeather = getWeatherInfo(daily.weather_code[i]);
        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <div class="forecast-date">${formatForecastDate(daily.time[i])}</div>
            <div class="forecast-icon">${forecastWeather.icon}</div>
            <div class="forecast-temp">
                ${Math.round(daily.temperature_2m_max[i])}°
                <span class="min">/ ${Math.round(daily.temperature_2m_min[i])}°</span>
            </div>
            <div class="forecast-desc">${forecastWeather.desc}</div>
        `;
        forecastContainer.appendChild(card);
    }
    
    document.getElementById('weatherContainer').classList.remove('hidden');
}

async function searchWeather() {
    const cityInput = document.getElementById('cityInput');
    const cityName = cityInput.value.trim();
    
    if (!cityName) {
        showError('请输入城市名称');
        return;
    }
    
    showLoading();
    
    try {
        const cityData = await getCityCoordinates(cityName);
        const weatherData = await getWeatherData(cityData.latitude, cityData.longitude);
        hideLoading();
        displayWeather(cityData, weatherData);
    } catch (error) {
        hideLoading();
        showError(error.message);
    }
}

document.getElementById('searchBtn').addEventListener('click', searchWeather);
document.getElementById('cityInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchWeather();
    }
});
