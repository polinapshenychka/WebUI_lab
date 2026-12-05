// варіант 23: Формула-1; Jolpica

const API_URL = "https://api.jolpi.ca/ergast/f1/current/driverStandings.json";
const STORAGE_KEY = "f1-favorites";

// елементи сторінки
const form = document.querySelector("#search-form");
const input = document.querySelector("#q");
const searchButton = document.querySelector("#search-button");
const statusLine = document.querySelector("#status");
const retryButton = document.querySelector("#retry");
const results = document.querySelector("#results");
const saved = document.querySelector("#saved");
const savedEmpty = document.querySelector("#saved-empty");

// стан проги
let allDrivers = null; // список з апі
let favorites = readFavorites();

// запит до апі
async function load(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

function parseDrivers(data) {
  const list = data.MRData.StandingsTable.StandingsLists[0];
  if (!list) return []; // сезон ще не має таблиці

  return list.DriverStandings.map((item) => ({
    id: item.Driver.driverId,
    position: item.position ?? item.positionText ?? "—",
    surname: item.Driver.familyName,
    team: item.Constructors[0]?.name ?? "—",
    points: item.points,
  }));
}

// пошук
async function search() {
  const query = input.value.trim().toLowerCase();

  results.replaceChildren(); // видалення старих карток
  retryButton.hidden = true;

  if (!query) {
    statusLine.textContent = "Введіть прізвище пілота.";
    return;
  }

  statusLine.textContent = "Шукаю…";
  searchButton.disabled = true;

  try {
    // один запит; подальші пошуки фільтрують існуючий масив
    if (allDrivers === null) {
      allDrivers = parseDrivers(await load(API_URL));
    }

    const found = allDrivers.filter((driver) =>
      driver.surname.toLowerCase().includes(query)
    );

    if (found.length === 0) {
      statusLine.textContent = "Нічого не знайдено";
      return;
    }

    statusLine.textContent = `Знайдено: ${found.length}`;
    for (const driver of found) {
      results.append(createCard(driver, "В улюблене", addFavorite));
    }
  } catch (error) {
    console.error(error);
    statusLine.textContent = "Не вдалося завантажити";
    retryButton.hidden = false;
  } finally {
    searchButton.disabled = false;
  }
}

// картка
function createElement(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function createCard(driver, buttonText, onClick) {
  const card = document.createElement("article");
  card.className = "card";

  const button = createElement("button", buttonText);
  button.type = "button";
  button.addEventListener("click", () => onClick(driver));

  card.append(
    createElement("p", `P${driver.position}`, "position"),
    createElement("h3", driver.surname),
    createElement("p", `Команда: ${driver.team}`, "team"),
    createElement("p", `Очки: ${driver.points}`),
    button
  );
  return card;
}

// улюблене
function readFavorites() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return []; // сховище недоступне
  }
}

function updateFavorites() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
  renderFavorites();
}

function addFavorite(driver) {
  // some() повертає true якщо айдішник вже є
  if (favorites.some((item) => item.id === driver.id)) return;
  favorites.push(driver);
  updateFavorites();
}

function removeFavorite(driver) {
  favorites = favorites.filter((item) => item.id !== driver.id);
  updateFavorites();
}

function renderFavorites() {
  const cards = favorites.map((driver) =>
    createCard(driver, "Прибрати", removeFavorite)
  );
  saved.replaceChildren(...cards);
  savedEmpty.hidden = favorites.length > 0;
}

form.addEventListener("submit", (event) => {
  event.preventDefault(); // не перезавантажувати сторінку на сабміт
  search();
});

retryButton.addEventListener("click", search);

renderFavorites(); // показати збережене після відкриття сторінки
