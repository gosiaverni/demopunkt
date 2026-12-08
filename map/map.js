
document.addEventListener("DOMContentLoaded", () => {

  const loader = document.getElementById("map-loader");
  const mapEl = document.getElementById("map");

  const categoryDropdown =
    document.getElementById("category-dropdown");

  const categoryButton =
    document.getElementById("category-dropdown-button");

  const categoryCheckboxes =
    document.querySelectorAll(
      "#category-dropdown-menu input[type='checkbox']"
    );

  if (!mapEl) return;


  // =========================
  // MAPA
  // =========================

  const map = L.map(mapEl).setView(
    [52.2297, 21.0122],
    6
  );

  L.tileLayer(
    "https://{s}.basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png?key=cb1_2he2_1_440a470de85a141af459d7b1",
    {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: "abcd",
      maxZoom: 20
    }
  ).addTo(map);


  // =========================
  // WYSZUKIWARKA NA MAPIE
  // =========================

  window.GEOCODE_URL = window.GEOCODE_URL ||
    "https://xlcjmhhaxjnizmpoqkoa.supabase.co/functions/v1/geocode";

  const mapSearchInput =
    document.getElementById("map-address-input");

  const mapSearchButton =
    document.getElementById("map-search-button");

  const mapAutocompleteList =
    document.getElementById("map-autocomplete-list");


  if (
    mapSearchInput &&
    mapAutocompleteList &&
    mapSearchButton
  ) {

    let autocompleteTimeout;
    let searchRequestId = 0;


    // Wyszukiwanie adresu

    async function searchMapAddress(address) {

      address = address.trim();

      if (address.length < 3) return;

      const requestId = ++searchRequestId;

      mapAutocompleteList.innerHTML = "";
      mapAutocompleteList.classList.remove("active");

      try {

        const response = await fetch(
          `${window.GEOCODE_URL}?q=${encodeURIComponent(address)}`
        );

        if (!response.ok) {
          throw new Error(`Geocode HTTP ${response.status}`);
        }

        const data = await response.json();

        if (requestId !== searchRequestId) return;

        if (!Array.isArray(data) || data.length === 0) {
          alert("Nie znaleziono takiego miejsca.");
          return;
        }

        const place = data[0];

        const lat = Number(place.lat);
        const lon = Number(place.lon);

        if (
          !Number.isFinite(lat) ||
          !Number.isFinite(lon)
        ) {
          throw new Error("Nieprawidłowe współrzędne adresu");
        }

        mapSearchInput.value =
          place.display_name || address;

        mapAutocompleteList.innerHTML = "";
        mapAutocompleteList.classList.remove("active");

        map.setView([lat, lon], 15, {
          animate: true
        });

      } catch (error) {

        if (requestId !== searchRequestId) return;

        console.error("Map search error:", error);

        alert("Nie udało się wyszukać miejsca. Spróbuj ponownie.");

      }

    }


    // Enter i Escape

    mapSearchInput.addEventListener("keydown", event => {

      if (event.key === "Enter") {

        event.preventDefault();

        searchMapAddress(mapSearchInput.value);

      }

      if (event.key === "Escape") {

        mapAutocompleteList.innerHTML = "";
        mapAutocompleteList.classList.remove("active");

      }

    });


    // Przycisk wyszukiwania

    mapSearchButton.addEventListener("click", () => {

      searchMapAddress(mapSearchInput.value);

    });


    // Autouzupełnianie adresów

    mapSearchInput.addEventListener("input", () => {

      const query = mapSearchInput.value.trim();

      clearTimeout(autocompleteTimeout);

      ++searchRequestId;

      if (query.length < 3) {

        mapAutocompleteList.innerHTML = "";
        mapAutocompleteList.classList.remove("active");

        return;

      }


      autocompleteTimeout = setTimeout(async () => {

        try {

          const response = await fetch(
            `${window.GEOCODE_URL}?q=${encodeURIComponent(query)}`
          );

          if (!response.ok) {
            throw new Error(`Geocode HTTP ${response.status}`);
          }

          const data = await response.json();

          if (mapSearchInput.value.trim() !== query) return;

          mapAutocompleteList.innerHTML = "";

          if (!Array.isArray(data) || data.length === 0) {

            mapAutocompleteList.classList.remove("active");

            return;

          }


          data.slice(0, 5).forEach(place => {

            const item = document.createElement("div");

            item.className = "autocomplete-item";

            item.textContent = place.display_name;

            item.addEventListener("click", () => {

              mapSearchInput.value = place.display_name;

              searchMapAddress(place.display_name);

            });

            mapAutocompleteList.appendChild(item);

          });

          mapAutocompleteList.classList.add("active");

        } catch (error) {

          console.error("Map autocomplete error:", error);

          mapAutocompleteList.innerHTML = "";

          mapAutocompleteList.classList.remove("active");

        }

      }, 350);

    });


    // Zamknięcie podpowiedzi

    document.addEventListener("click", event => {

      if (!event.target.closest("#map-search")) {

        mapAutocompleteList.classList.remove("active");

      }

    });

  }



  // =========================
  // WYSZUKIWANIE ADRESU Z URL
  // =========================

  const params =
    new URLSearchParams(window.location.search);

  const address = params.get("address");


  if (address) {

    if (loader) loader.style.display = "flex";

    mapEl.classList.remove("visible");

    fetch(
      `${window.GEOCODE_URL}?q=${encodeURIComponent(address)}`
    )

      .then(res => {

        if (!res.ok) {
          throw new Error(`Geocode HTTP ${res.status}`);
        }

        return res.json();

      })

      .then(data => {

        if (!Array.isArray(data) || !data.length) {
          throw new Error("Nie znaleziono adresu");
        }

        const place = data[0];

        const lat = Number(place.lat);
        const lon = Number(place.lon);

        if (
          !Number.isFinite(lat) ||
          !Number.isFinite(lon)
        ) {
          throw new Error("Nieprawidłowe współrzędne");
        }

        map.setView([lat, lon], 13);

        mapEl.classList.add("visible");

        if (loader) loader.style.display = "none";

        setTimeout(() => {
          map.invalidateSize();
        }, 50);

      })

      .catch(err => {

        console.error("Geocoding error:", err);

        mapEl.classList.add("visible");

        if (loader) loader.style.display = "none";

      });

  }



  // =========================
  // LOADER
  // =========================

  function hideLoader() {

    if (loader) {
      loader.style.display = "none";
    }

    mapEl.classList.add("visible");

    setTimeout(() => {
      map.invalidateSize();
    }, 50);

  }



  // =========================
  // IKONA PINEZKI
  // =========================

  const customIcon = L.icon({

    iconUrl: "/assets/pin.png",

    iconSize: [40, 40],

    iconAnchor: [20, 40]

  });



  // =========================
  // FORMAT DATY
  // =========================

  function formatDate(dateString) {

    if (!dateString) return "";

    const [y, m, d] = dateString.split("-");

    return `${d}.${m}.${y}`;

  }



  // =========================
  // BEZPIECZNE WYŚWIETLANIE TEKSTU
  // =========================

  function escapeHTML(value) {

    return String(value ?? "").replace(
      /[&<>"']/g,
      char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      })[char]
    );

  }


  function safeURL(value) {

    if (!value) return "";

    try {

      const url = new URL(
        value,
        window.location.origin
      );

      if (
        url.protocol !== "http:" &&
        url.protocol !== "https:"
      ) {
        return "";
      }

      return url.href;

    } catch {

      return "";

    }

  }



  // =========================
  // OTWIERANIE WYDARZENIA
  // =========================

  window.openEvent = function (eventLink) {

    const safeLink = safeURL(eventLink);

    if (!safeLink) return;

    window.location.href = safeLink;

  };



  // =========================
  // ODLEGŁOŚĆ I KIERUNEK
  // =========================

  function calculateDistance(lat1, lon1, lat2, lon2) {

    const R = 6371;

    const rad = value => value * Math.PI / 180;

    const dLat = rad(lat2 - lat1);
    const dLon = rad(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(lat1)) *
      Math.cos(rad(lat2)) *
      Math.sin(dLon / 2) ** 2;

    const c = 2 * Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

    return R * c;

  }


  // Kierunek geograficzny

  function calculateDirection(lat1, lon1, lat2, lon2) {

    const rad = value => value * Math.PI / 180;

    const deg = value => value * 180 / Math.PI;

    const dLon = rad(lon2 - lon1);

    const y =
      Math.sin(dLon) * Math.cos(rad(lat2));

    const x =
      Math.cos(rad(lat1)) * Math.sin(rad(lat2)) -
      Math.sin(rad(lat1)) *
      Math.cos(rad(lat2)) *
      Math.cos(dLon);

    const bearing = (
      deg(Math.atan2(y, x)) + 360
    ) % 360;

    const directions = [
      "N", "NE", "E", "SE",
      "S", "SW", "W", "NW"
    ];

    return directions[
      Math.round(bearing / 45) % 8
    ];

  }



  // =========================
  // NAJBLIŻSZE WYDARZENIE
  // =========================

  const nearestNotice =
    document.getElementById("nearest-event-notice");

  const nearestTitle =
    document.getElementById("nearest-event-title");

  const nearestDistance =
    document.getElementById("nearest-event-distance");

  const nearestShowButton =
    document.getElementById("nearest-event-show");


  let nearestEvent = null;


  function renderNearestEvent(events) {

    if (!nearestNotice) return;

    const bounds = map.getBounds();

    const center = map.getCenter();


    // Sprawdzamy wydarzenia w widocznym obszarze

    const visibleEvents = events.filter(event => {

      const lat = Number(event.lat);
      const lon = Number(event.lon);

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lon)
      ) {
        return false;
      }

      return bounds.contains([lat, lon]);

    });


    // Jeśli istnieją wydarzenia w obszarze,
    // ukrywamy komunikat

    if (visibleEvents.length > 0) {

      nearestNotice.hidden = true;

      nearestEvent = null;

      return;

    }


    // Wydarzenia z prawidłowymi współrzędnymi

    const availableEvents = events.filter(event => {

      return (
        event.lat != null &&
        event.lon != null &&
        Number.isFinite(Number(event.lat)) &&
        Number.isFinite(Number(event.lon))
      );

    });


    // Brak wydarzeń w bazie lub filtrze

    if (availableEvents.length === 0) {

      nearestNotice.hidden = true;

      nearestEvent = null;

      return;

    }


    // Obliczamy odległość od środka mapy

    const sortedEvents = availableEvents

      .map(event => {

        const distance = calculateDistance(
          center.lat,
          center.lng,
          Number(event.lat),
          Number(event.lon)
        );

        return {
          ...event,
          distance
        };

      })

      .sort((a, b) => a.distance - b.distance);


    // Najbliższe wydarzenie

    nearestEvent = sortedEvents[0];


    // Obliczamy kierunek

    const direction = calculateDirection(
      center.lat,
      center.lng,
      Number(nearestEvent.lat),
      Number(nearestEvent.lon)
    );


    // Formatujemy odległość

    const distanceText = nearestEvent.distance < 1

      ? `${Math.round(nearestEvent.distance * 1000)} m`

      : `${nearestEvent.distance.toFixed(1).replace(".", ",")} km`;


    // Wyświetlamy dane

    if (nearestTitle) {

      nearestTitle.textContent =
        nearestEvent.title || "Najbliższe wydarzenie";

    }

    if (nearestDistance) {

      nearestDistance.textContent =
        `${distanceText} od środka mapy · ${direction}`;

    }


    nearestNotice.hidden = false;

  }



  // =========================
  // POKAŻ NAJBLIŻSZE WYDARZENIE
  // =========================

  if (nearestShowButton) {

    nearestShowButton.addEventListener("click", () => {

      if (!nearestEvent) return;

      const destination = L.latLng(
        Number(nearestEvent.lat),
        Number(nearestEvent.lon)
      );

      const center = map.getCenter();

      const bounds = L.latLngBounds(
        center,
        destination
      );

      // Przybliżamy mapę do wydarzenia

      map.once("moveend", () => {

        const targetMarker = markers.find(marker => {

          const position = marker.getLatLng();

          return (
            Math.abs(position.lat - destination.lat) < 0.000001 &&
            Math.abs(position.lng - destination.lng) < 0.000001
          );

        });

        if (targetMarker) {
          targetMarker.openPopup();
        }

      });

      map.fitBounds(bounds, {

        padding: [60, 60],

        maxZoom: 13,

        animate: true

      });

    });

  }



  // =========================
  // DANE
  // =========================

  let allEvents = [];

  let markers = [];

  let currentlyFilteredEvents = [];



  // =========================
  // ŁADOWANIE WYDARZEŃ
  // =========================

  async function loadEvents() {

    try {

      const {
        data: events,
        error
      } = await supabaseClient

        .from("events")

        .select(
          "id, title, lat, lon, institution, end_date, cover_image, category, link"
        )

        .gte(
          "end_date",
          new Date().toISOString().split("T")[0]
        )

        .order(
          "end_date",
          {
            ascending: true
          }
        );


      if (error) {

        console.error("Events error:", error);

        hideLoader();

        return;

      }


      allEvents = events || [];

      renderMarkers();


    } catch (error) {

      console.error("Load events error:", error);

      hideLoader();

    }

  }



  // =========================
  // RENDEROWANIE PINEZEK
  // =========================

  function renderMarkers() {


    // Usuwamy poprzednie markery

    markers.forEach(marker => {

      map.removeLayer(marker);

    });

    markers = [];


    // =========================
    // WYBRANE KATEGORIE
    // =========================

    const selectedCategories =

      Array.from(categoryCheckboxes)

        .filter(checkbox => checkbox.checked)

        .map(checkbox => checkbox.value.toLowerCase());



    // =========================
    // FILTROWANIE WYDARZEŃ
    // =========================

    const filteredEvents = allEvents.filter(event => {


      // Nic nie zaznaczone
      // Pokazujemy wszystkie wydarzenia

      if (selectedCategories.length === 0) {

        return true;

      }


      return (

        event.category &&

        selectedCategories.includes(
          event.category.toLowerCase()
        )

      );

    });


    // Zapamiętujemy wydarzenia po filtrach

    currentlyFilteredEvents = filteredEvents;



    // =========================
    // GRUPOWANIE PO LOKALIZACJI
    // =========================

    const groupedEvents = {};


    filteredEvents.forEach(event => {

      if (
        event.lat == null ||
        event.lon == null
      ) {
        return;
      }


      const lat = Number(event.lat);

      const lon = Number(event.lon);


      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lon)
      ) {
        return;
      }


      const key = `${lat},${lon}`;


      if (!groupedEvents[key]) {

        groupedEvents[key] = {

          lat,

          lon,

          events: []

        };

      }


      groupedEvents[key].events.push(event);

    });



    // =========================
    // TWORZENIE PINEZEK
    // =========================

    Object.values(groupedEvents).forEach(group => {


      // IKONA

      const icon =

        group.events.length > 1

          ? L.divIcon({

              className: "event-group-marker",

              html: `
                <img src="/assets/pin.png">

                <span>
                  +${group.events.length - 1}
                </span>
              `,

              iconSize: [60, 40],

              iconAnchor: [20, 40]

            })

          : customIcon;



      // MARKER

      const marker = L.marker(

        [
          group.lat,
          group.lon
        ],

        {
          icon
        }

      ).addTo(map);



      // POPUP

      const popupContent = group.events

        .map(event => {

          const safeTitle = escapeHTML(event.title);

          const safeInstitution = escapeHTML(
            event.institution || ""
          );

          const safeDate = escapeHTML(
            formatDate(event.end_date)
          );

          const safeLink = escapeHTML(
            safeURL(event.link)
          );

          const imageURL = safeURL(event.cover_image);

          return `

            <div
              class="popup-card"
              role="link"
              tabindex="0"
              data-event-link="${safeLink}"
            >

              <div class="popup-title">
                ${safeTitle}
              </div>

              <div class="popup-content">

                <div class="popup-text">

                  <div class="popup-place">
                    ${safeInstitution}
                  </div>

                  <div class="popup-date">
                    do ${safeDate}
                  </div>

                </div>

                ${
                  imageURL
                    ? `
                      <img
                        class="popup-img"
                        loading="lazy"
                        src="${escapeHTML(imageURL)}"
                      >
                    `
                    : ""
                }

              </div>

            </div>

          `;

        })

        .join("");


      marker.bindPopup(popupContent);


      // Obsługa kliknięcia w wydarzenie

      marker.on("popupopen", event => {

        const popupElement = event.popup.getElement();

        if (!popupElement) return;

        popupElement
          .querySelectorAll(".popup-card")
          .forEach(card => {

            const openCard = () => {

              window.openEvent(
                card.dataset.eventLink
              );

            };

            card.addEventListener("click", openCard);

            card.addEventListener("keydown", keyEvent => {

              if (
                keyEvent.key === "Enter" ||
                keyEvent.key === " "
              ) {

                keyEvent.preventDefault();

                openCard();

              }

            });

          });

      });


      markers.push(marker);

    });



    // =========================
    // SPRAWDZANIE NAJBLIŻSZEGO WYDARZENIA
    // =========================

    renderNearestEvent(currentlyFilteredEvents);


    hideLoader();

  }



  // =========================
  // AKTUALIZACJA PO PRZESUNIĘCIU MAPY
  // =========================

  map.on("moveend", () => {

    renderNearestEvent(currentlyFilteredEvents);

  });



  // =========================
  // DROPDOWN KATEGORII
  // =========================

  if (categoryButton && categoryDropdown) {

    categoryButton.addEventListener("click", () => {

      categoryDropdown.classList.toggle("open");

    });

  }



  // =========================
  // CHECKBOXY
  // =========================

  categoryCheckboxes.forEach(checkbox => {

    checkbox.addEventListener("change", () => {

      const selected = Array.from(categoryCheckboxes)

        .filter(checkbox => checkbox.checked);


      if (selected.length === 0) {

        if (categoryButton) {
          categoryButton.textContent = "wszystkie kategorie";
        }

      }

      else if (selected.length === 1) {

        if (categoryButton) {

          categoryButton.textContent =
            selected[0].nextElementSibling.textContent;

        }

      }

      else {

        if (categoryButton) {

          categoryButton.textContent =
            `${selected.length} kategorii`;

        }

      }


      // Ponowne renderowanie wydarzeń i komunikatu

      renderMarkers();

    });

  });



  // =========================
  // ZAMYKANIE DROPDOWNU
  // =========================

  document.addEventListener("click", event => {

    if (
      categoryDropdown &&
      !categoryDropdown.contains(event.target)
    ) {

      categoryDropdown.classList.remove("open");

    }

  });



  // =========================
  // START
  // =========================

  map.whenReady(() => {

    loadEvents();

  });

});
