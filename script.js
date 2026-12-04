const API_URL = 'https://pokeapi.co/api/v2/pokemon';

const pokemonList = document.getElementById('pokemonList');
const scrollObserver = document.getElementById('scrollObserver');
const loadingMessage = document.getElementById('loadingMessage');
const searchInput = document.getElementById('searchInput');
const randomButton = document.querySelector('.random_button');

const LIMIT = 32;

let offset = 0;
let isLoading = false;
let hasMore = true;
let isSearching = false;

let pokemonIndex = null;
let searchTimeout = null;
let requestId = 0;

async function getPokemonIndex() {
    if (pokemonIndex) return pokemonIndex;

    const response = await fetch(`${API_URL}?limit=100000&offset=0`);

    if (!response.ok) {
        throw new Error('Erro ao buscar índice de Pokémon');
    }

    const data = await response.json();

    pokemonIndex = data.results;
    return pokemonIndex;
}

async function getPokemonDetails(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error('Erro ao buscar detalhes do Pokémon');
    }

    return response.json();
}

async function getPokemons() {
    if (isLoading || !hasMore || isSearching) return;

    isLoading = true;
    loadingMessage.style.display = 'block';
    loadingMessage.textContent = 'Carregando Pokémon...';

    observer.unobserve(scrollObserver);

    const currentRequest = requestId;

    try {
        const response = await fetch(
            `${API_URL}?limit=${LIMIT}&offset=${offset}`
        );

        if (!response.ok) {
            throw new Error('Erro ao buscar Pokémon');
        }

        const data = await response.json();

        const pokemons = await Promise.all(
            data.results.map(pokemon => getPokemonDetails(pokemon.url))
        );

        if (currentRequest !== requestId) return;

        renderPokemons(pokemons);

        offset += data.results.length;
        hasMore = data.next !== null;

        loadingMessage.style.display = 'none';

    } catch (error) {
        if (currentRequest !== requestId) return;

        console.error('Erro:', error);
        loadingMessage.textContent = 'Erro ao carregar Pokémon. Clique para tentar novamente.';
        loadingMessage.style.display = 'block';

    } finally {
        if (currentRequest === requestId) {
            isLoading = false;

            if (hasMore && !isSearching) {
                observer.observe(scrollObserver);
            }
        }
    }
}

function renderPokemons(pokemons) {
    pokemons.forEach(pokemon => {
        const card = document.createElement('div');

        card.classList.add('pokemon_card');

        const image =
            pokemon.sprites.other['official-artwork'].front_default ||
            pokemon.sprites.front_default;

        card.innerHTML = `
            <img
                src="${image || ''}"
                alt="${pokemon.name}"
                loading="lazy"
            >

            <span class="pokemon_number">
                #${String(pokemon.id).padStart(3, '0')}
            </span>

            <h2>${pokemon.name}</h2>
        `;

        pokemonList.appendChild(card);
    });
}

async function searchPokemon(value) {
    const currentRequest = ++requestId;

    isSearching = value.length > 0;
    isLoading = false;

    observer.unobserve(scrollObserver);

    pokemonList.innerHTML = '';

    if (!value) {
        offset = 0;
        hasMore = true;
        isSearching = false;

        loadingMessage.style.display = 'none';

        observer.observe(scrollObserver);
        getPokemons();
        return;
    }

    loadingMessage.textContent = 'Pesquisando Pokémon...';
    loadingMessage.style.display = 'block';

    try {
        const index = await getPokemonIndex();

        if (currentRequest !== requestId) return;

        const normalizedValue = value.toLowerCase();

        const results = index.filter(pokemon => {
            const nameMatches = pokemon.name.includes(normalizedValue);
            const numberMatches = String(
                pokemon.url.match(/\/pokemon\/(\d+)\//)?.[1] || ''
            ).includes(normalizedValue);

            return nameMatches || numberMatches;
        });

        if (results.length === 0) {
            loadingMessage.textContent = 'Nenhum Pokémon encontrado.';
            return;
        }

        const pokemons = await Promise.all(
            results.slice(0, 50).map(pokemon =>
                getPokemonDetails(pokemon.url)
            )
        );

        if (currentRequest !== requestId) return;

        renderPokemons(pokemons);

        loadingMessage.style.display = 'none';

    } catch (error) {
        if (currentRequest !== requestId) return;

        console.error('Erro na pesquisa:', error);
        loadingMessage.textContent = 'Erro ao pesquisar Pokémon.';
        loadingMessage.style.display = 'block';
    }
}

async function getRandomPokemon() {
    const currentRequest = ++requestId;

    isSearching = true;
    isLoading = true;

    observer.unobserve(scrollObserver);

    randomButton.disabled = true;
    searchInput.value = '';

    pokemonList.innerHTML = '';

    loadingMessage.textContent = 'Sorteando Pokémon...';
    loadingMessage.style.display = 'block';

    try {
        const index = await getPokemonIndex();

        const randomIndex = Math.floor(Math.random() * index.length);
        const randomPokemon = index[randomIndex];

        const pokemon = await getPokemonDetails(randomPokemon.url);

        if (currentRequest !== requestId) return;

        renderPokemons([pokemon]);

        loadingMessage.style.display = 'none';

    } catch (error) {
        if (currentRequest !== requestId) return;

        console.error('Erro ao sortear Pokémon:', error);

        loadingMessage.textContent = 'Não foi possível sortear um Pokémon.';
        loadingMessage.style.display = 'block';

    } finally {
        if (currentRequest === requestId) {
            isLoading = false;
            randomButton.disabled = false;
        }
    }
}

const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
        getPokemons();
    }
}, {
    rootMargin: '300px'
});

searchInput.addEventListener('input', () => {
    clearTimeout(searchTimeout);

    searchTimeout = setTimeout(() => {
        searchPokemon(searchInput.value.trim());
    }, 350);
});

loadingMessage.addEventListener('click', () => {
    if (!isLoading && !isSearching) {
        getPokemons();
    }
});

randomButton.addEventListener('click', getRandomPokemon);

observer.observe(scrollObserver);


getPokemons();