const API_KEY = '8a74c9ef0fac67f3c74070f240a09e90';
const API_URL = `https://api.themoviedb.org/3/movie/now_playing?api_key=${API_KEY}&language=ko-KR&region=KR&page=1`;
const POSTER_BASE = 'https://image.tmdb.org/t/p/w500';
const BACKDROP_BASE = 'https://image.tmdb.org/t/p/w1280';

const featuredLoadingEl = document.getElementById('featured-loading');
const featuredContentEl = document.getElementById('featured-content');
const featuredImgEl = document.getElementById('featured-img');
const featuredTitleEl = document.getElementById('featured-title');
const featuredCountryEl = document.getElementById('featured-country');
const featuredOverviewEl = document.getElementById('featured-overview');
const featuredDateEl = document.getElementById('featured-date');
const featuredRatingEl = document.getElementById('featured-rating');
const errorEl = document.getElementById('error');
const errorMessageEl = document.getElementById('error-message');
const movieGridEl = document.getElementById('movie-grid');
const retryBtn = document.getElementById('retry-btn');

let activeCard = null;

const FETCH_TIMEOUT_MS = 10000;

function setVisible(el, visible) {
  if (!el) return;
  el.hidden = !visible;
  el.classList.toggle('is-hidden', !visible);
}

async function fetchWithTimeout(url, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

function getPosterUrl(posterPath) {
  if (!posterPath) return null;
  return `${POSTER_BASE}${posterPath}`;
}

function getBackdropUrl(movie) {
  if (movie.backdrop_path) {
    return `${BACKDROP_BASE}${movie.backdrop_path}`;
  }
  return getPosterUrl(movie.poster_path);
}

function getKoreanTitle(movie) {
  return movie.title || movie.original_title;
}

function formatReleaseDate(dateString) {
  if (!dateString) return '출시일 미정';

  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);

  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatRating(voteAverage) {
  if (voteAverage == null || voteAverage === 0) return null;
  return voteAverage.toFixed(1);
}

const regionNamesKo = new Intl.DisplayNames(['ko'], { type: 'region' });

const LANGUAGE_TO_COUNTRY = {
  ko: 'KR',
  en: 'US',
  ja: 'JP',
  zh: 'CN',
  fr: 'FR',
  de: 'DE',
  es: 'ES',
  it: 'IT',
  hi: 'IN',
  th: 'TH',
  vi: 'VN',
  id: 'ID',
  pt: 'BR',
  ru: 'RU',
};

function getKoreanCountryName(isoCode) {
  if (!isoCode) return '';

  try {
    return regionNamesKo.of(isoCode) || isoCode;
  } catch {
    return isoCode;
  }
}

function getCountryFromLanguage(languageCode) {
  if (!languageCode) return '';

  const countryCode = LANGUAGE_TO_COUNTRY[languageCode] || languageCode.toUpperCase();
  return getKoreanCountryName(countryCode);
}

function getCountryText(movie) {
  const countries = movie.production_countries;

  if (countries?.length) {
    return countries
      .map((country) => getKoreanCountryName(country.iso_3166_1))
      .filter(Boolean)
      .join(' · ');
  }

  return getCountryFromLanguage(movie.original_language);
}

async function enrichMovie(movie) {
  try {
    const url = `https://api.themoviedb.org/3/movie/${movie.id}?api_key=${API_KEY}&language=ko-KR`;
    const response = await fetchWithTimeout(url);

    if (!response.ok) return movie;

    const details = await response.json();
    return {
      ...movie,
      production_countries: details.production_countries || [],
    };
  } catch {
    return movie;
  }
}

async function enrichMovies(movies) {
  return Promise.all(movies.map(enrichMovie));
}

function updateFeatured(movie) {
  const imageUrl = getBackdropUrl(movie);
  const title = getKoreanTitle(movie);
  const score = formatRating(movie.vote_average);

  if (imageUrl) {
    featuredImgEl.src = imageUrl;
    featuredImgEl.alt = `${title} 이미지`;
    setVisible(featuredImgEl, true);
  } else {
    setVisible(featuredImgEl, false);
  }

  featuredTitleEl.textContent = title;

  const countryText = getCountryText(movie);
  if (featuredCountryEl) {
    featuredCountryEl.textContent = countryText;
    featuredCountryEl.hidden = !countryText;
  }

  featuredOverviewEl.textContent = movie.overview || '줄거리 정보가 없습니다.';
  featuredDateEl.textContent = formatReleaseDate(movie.release_date);
  featuredRatingEl.textContent = score ? `★ ${score}` : '평점 없음';

  setVisible(featuredLoadingEl, false);
  setVisible(featuredContentEl, true);
}

function setActiveCard(card) {
  if (activeCard) {
    activeCard.classList.remove('movie-card--active');
  }
  activeCard = card;
  if (activeCard) {
    activeCard.classList.add('movie-card--active');
  }
}

function createMovieCard(movie) {
  const card = document.createElement('article');
  card.className = 'movie-card';
  card.addEventListener('click', () => {
    updateFeatured(movie);
    setActiveCard(card);
    document.getElementById('featured').scrollIntoView({ behavior: 'smooth' });
  });

  const posterWrap = document.createElement('div');
  posterWrap.className = 'movie-card__poster-wrap';

  const posterUrl = getPosterUrl(movie.poster_path);

  if (posterUrl) {
    const img = document.createElement('img');
    img.className = 'movie-card__poster';
    img.src = posterUrl;
    img.alt = `${getKoreanTitle(movie)} 포스터`;
    img.loading = 'lazy';
    posterWrap.appendChild(img);
  } else {
    const placeholder = document.createElement('div');
    placeholder.className = 'movie-card__poster movie-card__poster--placeholder';
    placeholder.textContent = '포스터 없음';
    posterWrap.appendChild(placeholder);
  }

  const info = document.createElement('div');
  info.className = 'movie-card__info';

  const titleRow = document.createElement('div');
  titleRow.className = 'title-row title-row--card';

  const title = document.createElement('h3');
  title.className = 'movie-card__title';
  title.textContent = getKoreanTitle(movie);

  const country = document.createElement('span');
  country.className = 'country-badge country-badge--card';
  const countryText = getCountryText(movie);
  country.textContent = countryText;
  country.hidden = !countryText;

  titleRow.appendChild(title);
  titleRow.appendChild(country);

  const meta = document.createElement('div');
  meta.className = 'movie-card__meta';

  const releaseDate = document.createElement('p');
  releaseDate.className = 'movie-card__release-date';
  releaseDate.textContent = formatReleaseDate(movie.release_date);

  const rating = document.createElement('p');
  rating.className = 'movie-card__rating';
  const score = formatRating(movie.vote_average);
  rating.textContent = score ? `★ ${score}` : '평점 없음';

  meta.appendChild(releaseDate);
  meta.appendChild(rating);

  info.appendChild(titleRow);
  info.appendChild(meta);

  card.appendChild(posterWrap);
  card.appendChild(info);

  return card;
}

function showLoading() {
  setVisible(featuredLoadingEl, true);
  setVisible(featuredContentEl, false);
  setVisible(featuredImgEl, false);
  setVisible(errorEl, false);
  setVisible(movieGridEl, false);
}

function showError(message) {
  setVisible(featuredLoadingEl, false);
  setVisible(featuredContentEl, false);
  setVisible(featuredImgEl, false);
  setVisible(errorEl, true);
  setVisible(movieGridEl, false);

  if (errorMessageEl && message) {
    errorMessageEl.textContent = message;
  }
}

function showMovies(movies) {
  setVisible(errorEl, false);
  setVisible(movieGridEl, true);
  movieGridEl.innerHTML = '';
  activeCard = null;

  movies.forEach((movie, index) => {
    const card = createMovieCard(movie);
    movieGridEl.appendChild(card);

    if (index === 0) {
      updateFeatured(movie);
      setActiveCard(card);
    }
  });
}

async function fetchMovies() {
  showLoading();

  try {
    const response = await fetchWithTimeout(API_URL);

    if (!response.ok) {
      throw new Error(`API 요청 실패 (${response.status})`);
    }

    const data = await response.json();
    const movies = data.results || [];

    if (movies.length === 0) {
      showError('표시할 영화가 없습니다.');
      return;
    }

    const enrichedMovies = await enrichMovies(movies);
    showMovies(enrichedMovies);
  } catch (err) {
    console.error('영화 데이터 로드 오류:', err);

    if (err.name === 'AbortError') {
      showError('영화 정보 요청 시간이 초과되었습니다. 네트워크 연결을 확인해 주세요.');
      return;
    }

    showError('영화 정보를 불러오지 못했습니다. 브라우저에서 http://localhost:8080 으로 열어 주세요.');
  }
}

function init() {
  if (!featuredLoadingEl || !errorEl || !movieGridEl || !retryBtn) {
    console.error('필수 DOM 요소를 찾을 수 없습니다.');
    return;
  }

  retryBtn.addEventListener('click', fetchMovies);
  fetchMovies();
}

document.addEventListener('DOMContentLoaded', init);
