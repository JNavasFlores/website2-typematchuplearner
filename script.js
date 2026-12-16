
const api = 'https://pokeapi.co/api/v2/';
const cache = new Map();

const message = document.getElementById('message');
const movesBox = document.getElementById('moves');
const next = document.getElementById('next');

const titleMenu = document.getElementById('title-menu');
const instructionsMenu = document.getElementById('instructions-menu');
const modeMenu = document.getElementById('mode-menu');
const difficultyMenu = document.getElementById('difficulty-menu');
const recordsMenu = document.getElementById('records-menu');

const howToPlayButton = document.getElementById('how-to-play');
const titleLoading = document.getElementById('title-loading');

const game = document.getElementById('game');
const battlefield = document.getElementById('battlefield');
const roundDisplay = document.getElementById('round');
const storageWarning = document.getElementById('storage-warning');

const resumeButton = document.getElementById('resume');
const endlessStatus = document.getElementById('endless-status');
const endlessScore = document.getElementById('endless-score');
const hearts = document.querySelectorAll('.heart');

const exitControls = document.getElementById('exit-controls');
const exitButton = document.getElementById('exit-game');
const giveUpButton = document.getElementById('give-up');
const resultButtons = document.getElementById('result-buttons');

const volumeSlider = document.getElementById('volume');
const volumeValue = document.getElementById('volume-value');
const muteButton = document.getElementById('mute');
const audioWarning = document.getElementById('audio-warning');

let round = 1;
let score = 0;
let lives = 3;

let finished = false;
let retry = false;
let answered = false;

let difficulty = 'Easy';
let mode = 'Standard';
let selectedMode = 'Standard';

let moveCount = 2;
let enemyTypeCount = 1;

let currentBattle = null;
let selectedAnswer = null;

let battleRequest = 0;


// Title screen Pokémon

async function loadTitleBattle() {
    titleLoading.textContent = 'Loading Pokémon...';
    titleLoading.hidden = false;

    const playerId = Math.floor(Math.random() * 151) + 1;

    let enemyId = Math.floor(Math.random() * 151) + 1;

    // Prevent both Pokémon from being the same

    while (enemyId === playerId) {
        enemyId = Math.floor(Math.random() * 151) + 1;
    }

    try {
        const [player, enemy] = await Promise.all([
            getData(api + 'pokemon/' + playerId),
            getData(api + 'pokemon/' + enemyId)
        ]);

        showTitlePokemon(player, 'player');
        showTitlePokemon(enemy, 'enemy');

        titleLoading.hidden = true;

    } catch (error) {
        titleLoading.textContent =
            'Unable to load title screen Pokémon.';

        console.warn(error);
    }
}


// Display a title screen Pokémon

function showTitlePokemon(pokemon, side) {
    const img = document.getElementById(
        'title-' + side + '-sprite'
    );

    const view = side === 'player'
        ? 'back_default'
        : 'front_default';

    const gba =
        pokemon.sprites.versions?.['generation-iii']?.['firered-leafgreen'];

    img.src =
        gba?.[view] ||
        pokemon.sprites[view] ||
        pokemon.sprites.front_default;

    img.alt = nameOf(pokemon.name) +
        (side === 'player' ? ' battle sprite' : ' opponent sprite');

    img.hidden = false;
}


// Check whether the instructions have been opened

function loadInstructionsStatus() {
    try {
        const hasRead = localStorage.getItem(
            'typeMatchUpInstructionsRead'
        );

        if (hasRead === 'true') {
            howToPlayButton.classList.remove('unread');
        }

    } catch (error) {
        console.warn('Unable to load instructions status.', error);
    }
}


// Mark the instructions as read

function markInstructionsRead() {
    howToPlayButton.classList.remove('unread');

    try {
        localStorage.setItem(
            'typeMatchUpInstructionsRead',
            'true'
        );

    } catch (error) {
        console.warn('Unable to save instructions status.', error);
    }
}


// Type symbol positions in images.png

const typePositions = {
    normal:   [0, 0],
    fire:     [1, 0],
    water:    [2, 0],
    grass:    [3, 0],
    electric: [4, 0],
    ice:      [5, 0],

    fighting: [0, 1],
    poison:   [1, 1],
    ground:   [2, 1],
    flying:   [3, 1],
    psychic:  [4, 1],
    bug:      [5, 1],

    rock:     [0, 2],
    ghost:    [1, 2],
    dragon:   [2, 2],
    dark:     [3, 2],
    steel:    [4, 2],
    fairy:    [5, 2]
};


// Create a type symbol from the sprite sheet

function createTypeIcon(type, size) {
    const icon = document.createElement('span');

    icon.className = 'type-icon';
    icon.setAttribute('aria-hidden', 'true');

    const position = typePositions[type];

    if (!position) {
        icon.hidden = true;
        return icon;
    }

    const scale = size / 83.33;

    const x = -(position[0] * 83.33 * scale);

    const y = -((83.33 + position[1] * 83.33) * scale);

    icon.style.width = size + 'px';
    icon.style.height = size + 'px';

    icon.style.backgroundSize =
        `${500 * scale}px ${500 * scale}px`;

    icon.style.backgroundPosition = `${x}px ${y}px`;

    return icon;
}


// Create a type symbol accompanied by its name

function createTypeLabel(type, size) {
    const label = document.createElement('span');

    label.className = 'type-label';

    label.append(createTypeIcon(type, size));

    label.append(document.createTextNode(nameOf(type)));

    return label;
}


// Audio variables

let audioContext = null;
let gainNode = null;
let currentSound = null;
let soundRequest = 0;

const audioCache = new Map();

let volume = 0.5;
let muted = false;


// Retrieve saved audio settings

function loadAudioSettings() {
    try {
        const saved = localStorage.getItem('typeMatchUpAudio');

        if (saved) {
            const settings = JSON.parse(saved);

            if (
                typeof settings.volume === 'number' &&
                settings.volume >= 0 &&
                settings.volume <= 1
            ) {
                volume = settings.volume;
            }

            if (typeof settings.muted === 'boolean') {
                muted = settings.muted;
            }
        }

    } catch (error) {
        console.warn('Unable to load audio settings.', error);
    }
}


// Save audio settings

function saveAudioSettings() {
    try {
        localStorage.setItem(
            'typeMatchUpAudio',
            JSON.stringify({
                volume: volume,
                muted: muted
            })
        );

    } catch (error) {
        console.warn('Unable to save audio settings.', error);
    }
}


// Update the volume and mute controls

function updateAudioControls() {
    volumeSlider.value = Math.round(volume * 100);

    volumeValue.textContent =
        Math.round(volume * 100) + '%';

    muteButton.textContent = muted ? 'Unmute' : 'Mute';

    muteButton.setAttribute('aria-pressed', String(muted));

    if (gainNode) {
        gainNode.gain.value = muted ? 0 : volume;
    }
}


// Initialize the Web Audio API

async function initializeAudio() {
    try {
        if (!audioContext) {
            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContextClass) {
                throw new Error('Web Audio API is not supported');
            }

            audioContext = new AudioContextClass();

            gainNode = audioContext.createGain();

            gainNode.connect(audioContext.destination);

            updateAudioControls();
        }

        if (audioContext.state === 'suspended') {
            await audioContext.resume();
        }

        return audioContext.state === 'running';

    } catch (error) {
        audioWarning.textContent = 'Audio is unavailable.';

        audioWarning.hidden = false;

        console.warn(error);

        return false;
    }
}


// Retrieve and decode a Pokémon cry

async function getCry(url) {
    if (audioCache.has(url)) {
        return audioCache.get(url);
    }

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error('Unable to retrieve Pokémon cry');
    }

    const audioData = await response.arrayBuffer();

    const audioBuffer =
        await audioContext.decodeAudioData(audioData);

    audioCache.set(url, audioBuffer);

    return audioBuffer;
}


// Stop the currently playing cry

function stopCry() {
    soundRequest++;

    if (currentSound) {
        const source = currentSound;

        currentSound = null;

        try {
            source.stop();
        } catch (error) {
            console.warn(error);
        }

        source.disconnect();
    }
}


// Play a Pokémon's fainting cry

async function playFaintCry(pokemon) {
    stopCry();

    if (muted || volume === 0) {
        return;
    }

    const request = soundRequest;

    try {
        const ready = await initializeAudio();

        if (!ready || request !== soundRequest) {
            return;
        }

        const urls = [
            pokemon.cries?.legacy,
            pokemon.cries?.latest
        ].filter(Boolean);

        let audioBuffer = null;

        for (const url of urls) {
            try {
                audioBuffer = await getCry(url);
                break;

            } catch (error) {
                console.warn('Unable to load cry:', url);
            }
        }

        if (!audioBuffer) {
            throw new Error('No playable Pokémon cry found');
        }

        if (
            request !== soundRequest ||
            muted ||
            volume === 0
        ) {
            return;
        }

        const source = audioContext.createBufferSource();

        source.buffer = audioBuffer;

        source.playbackRate.value = 0.8;

        source.connect(gainNode);

        currentSound = source;

        source.onended = () => {
            if (currentSound === source) {
                currentSound = null;
            }

            source.disconnect();
        };

        source.start();

        audioWarning.hidden = true;

    } catch (error) {
        if (request === soundRequest) {
            audioWarning.textContent =
                'Unable to play Pokémon cry.';

            audioWarning.hidden = false;
        }

        console.warn(error);
    }
}


// Audio control events

volumeSlider.addEventListener('input', () => {
    volume = Number(volumeSlider.value) / 100;

    updateAudioControls();
    saveAudioSettings();
});

muteButton.addEventListener('click', () => {
    muted = !muted;

    if (muted) {
        stopCry();
    }

    updateAudioControls();
    saveAudioSettings();
});

loadAudioSettings();
updateAudioControls();


// Create empty difficulty records

function emptyDifficultyRecords() {
    return {
        correct: 0,
        incorrect: 0,
        currentStreak: 0,
        bestStreak: 0,
        perfectGames: 0,
        highScore: 0,
        furthestRound: 0
    };
}


// Create empty records

function emptyRecords() {
    return {
        correct: 0,
        incorrect: 0,

        Easy: emptyDifficultyRecords(),
        Normal: emptyDifficultyRecords(),
        Hard: emptyDifficultyRecords(),

        savedEndless: null
    };
}


// Validate a saved Endless run

function validEndlessSave(saved) {
    if (!saved || typeof saved !== 'object') {
        return false;
    }

    if (!['Easy', 'Normal', 'Hard'].includes(saved.difficulty)) {
        return false;
    }

    if (
        !Number.isSafeInteger(saved.round) ||
        saved.round < 1 ||
        !Number.isSafeInteger(saved.score) ||
        saved.score < 0 ||
        !Number.isSafeInteger(saved.lives) ||
        saved.lives < 1 ||
        saved.lives > 3
    ) {
        return false;
    }

    if (typeof saved.answered !== 'boolean') {
        return false;
    }

    const roundsAnswered =
        saved.score + (3 - saved.lives);

    if (
        roundsAnswered !==
        saved.round - (saved.answered ? 0 : 1)
    ) {
        return false;
    }

    // A round may have been saved while it was loading

    if (saved.battle === null) {
        return !saved.answered &&
            saved.selectedAnswer === null;
    }

    const battle = saved.battle;

    const expectedMoves =
        saved.difficulty === 'Easy' ? 2 : 4;

    if (
        !battle ||
        !battle.player?.name ||
        !battle.enemy?.name ||
        !Array.isArray(battle.player.types) ||
        !Array.isArray(battle.enemy.types) ||
        !battle.player.sprites ||
        !battle.enemy.sprites ||
        !Array.isArray(battle.choices) ||
        battle.choices.length !== expectedMoves
    ) {
        return false;
    }

    for (const choice of battle.choices) {
        if (
            !choice?.move?.name ||
            !choice.move.type?.name ||
            !Number.isFinite(choice.multiplier)
        ) {
            return false;
        }
    }

    if (
        battle.choices.filter(c => c.multiplier > 1).length !== 1
    ) {
        return false;
    }

    if (saved.answered) {
        return Number.isInteger(saved.selectedAnswer) &&
            saved.selectedAnswer >= 0 &&
            saved.selectedAnswer < battle.choices.length;
    }

    return saved.selectedAnswer === null;
}


// Retrieve saved records from LocalStorage

function loadRecords() {
    const defaults = emptyRecords();

    try {
        const saved = localStorage.getItem('typeMatchUpRecords');

        if (!saved) {
            return defaults;
        }

        const data = JSON.parse(saved);

        for (const key of ['correct', 'incorrect']) {
            if (
                Number.isSafeInteger(data[key]) &&
                data[key] >= 0
            ) {
                defaults[key] = data[key];
            }
        }

        for (const level of ['Easy', 'Normal', 'Hard']) {
            for (const key of Object.keys(defaults[level])) {
                const value = data[level]?.[key];

                if (
                    Number.isSafeInteger(value) &&
                    value >= 0
                ) {
                    defaults[level][key] = value;
                }
            }
        }

        if (validEndlessSave(data.savedEndless)) {
            defaults.savedEndless = data.savedEndless;

        } else if (data.savedEndless) {
            storageWarning.textContent =
                'Unable to restore the saved Endless run.';

            storageWarning.hidden = false;
        }

    } catch (error) {
        storageWarning.textContent =
            'Unable to load saved records.';

        storageWarning.hidden = false;
    }

    return defaults;
}

let records = loadRecords();


// Save records and the Endless run together

function saveRecords() {
    try {
        localStorage.setItem(
            'typeMatchUpRecords',
            JSON.stringify(records)
        );

        storageWarning.hidden = true;

        return true;

    } catch (error) {
        storageWarning.textContent =
            'Unable to save data. Progress may be lost when you leave.';

        storageWarning.hidden = false;

        return false;
    }
}


// Update the Resume Endless button

function updateResumeButton() {
    resumeButton.hidden = !records.savedEndless;
}


// Keep only the Pokémon data needed to restore a battle

function compactPokemon(pokemon) {
    const gba =
        pokemon.sprites.versions?.['generation-iii']?.['firered-leafgreen'];

    return {
        id: pokemon.id,
        name: pokemon.name,
        types: pokemon.types,
        cries: pokemon.cries,

        sprites: {
            front_default: pokemon.sprites.front_default,
            back_default: pokemon.sprites.back_default,

            versions: {
                'generation-iii': {
                    'firered-leafgreen': gba
                }
            }
        }
    };
}


// Keep only the move data needed to restore a battle

function compactBattle(battle) {
    if (!battle) {
        return null;
    }

    return {
        player: compactPokemon(battle.player),
        enemy: compactPokemon(battle.enemy),

        choices: battle.choices.map(choice => ({
            move: {
                name: choice.move.name,
                type: choice.move.type
            },

            multiplier: choice.multiplier
        }))
    };
}


// Update Endless high scores

function updateEndlessRecords() {
    const current = records[difficulty];

    current.highScore = Math.max(
        current.highScore,
        score
    );

    current.furthestRound = Math.max(
        current.furthestRound,
        round
    );
}


// Save the current Endless run

function saveEndlessRun() {
    if (mode !== 'Endless' || finished) {
        return false;
    }

    if (lives <= 0) {
        records.savedEndless = null;

    } else {
        records.savedEndless = {
            difficulty: difficulty,
            round: round,
            score: score,
            lives: lives,
            answered: answered,
            selectedAnswer: selectedAnswer,
            battle: compactBattle(currentBattle)
        };
    }

    updateResumeButton();

    return saveRecords();
}


// Record an answered question

function recordAnswer(isCorrect) {
    const current = records[difficulty];

    if (isCorrect) {
        records.correct++;
        current.correct++;

        current.currentStreak++;

        if (current.currentStreak > current.bestStreak) {
            current.bestStreak = current.currentStreak;
        }

        // Perfect games only count in Standard mode

        if (
            mode === 'Standard' &&
            round === 5 &&
            score === 5
        ) {
            current.perfectGames++;
        }

    } else {
        records.incorrect++;
        current.incorrect++;

        current.currentStreak = 0;
    }

    if (mode === 'Endless') {
        updateEndlessRecords();
        saveEndlessRun();

    } else {
        saveRecords();
    }
}


// Calculate accuracy

function accuracy(correct, incorrect) {
    const total = correct + incorrect;

    if (total === 0) {
        return '0%';
    }

    return ((correct / total) * 100).toFixed(1) + '%';
}


// Display saved records

function showRecords() {
    document.getElementById('total-correct').textContent =
        records.correct;

    document.getElementById('total-incorrect').textContent =
        records.incorrect;

    document.getElementById('total-rounds').textContent =
        records.correct + records.incorrect;

    document.getElementById('total-accuracy').textContent =
        accuracy(records.correct, records.incorrect);

    for (const level of ['Easy', 'Normal', 'Hard']) {
        const current = records[level];
        const id = level.toLowerCase();

        document.getElementById(id + '-accuracy').textContent =
            accuracy(current.correct, current.incorrect);

        document.getElementById(id + '-streak').textContent =
            current.bestStreak;

        document.getElementById(id + '-perfect').textContent =
            current.perfectGames;

        document.getElementById(id + '-high-score').textContent =
            current.highScore;

        document.getElementById(id + '-furthest-round').textContent =
            current.furthestRound;
    }
}


// Reset records without deleting a saved Endless run

function resetRecords() {
    const confirmed = confirm(
        'Are you sure you want to reset all records?'
    );

    if (confirmed) {
        const savedRun = records.savedEndless;

        records = emptyRecords();

        records.savedEndless = savedRun;

        saveRecords();
        showRecords();
    }
}


// Display a selected screen

function showScreen(screen) {
    if (screen !== game) {
        stopCry();

        battleRequest++;
    }

    titleMenu.hidden = screen !== titleMenu;
    instructionsMenu.hidden = screen !== instructionsMenu;
    modeMenu.hidden = screen !== modeMenu;
    difficultyMenu.hidden = screen !== difficultyMenu;
    recordsMenu.hidden = screen !== recordsMenu;
    game.hidden = screen !== game;

    roundDisplay.hidden = screen !== game;

    updateResumeButton();

    const firstButton = screen.querySelector(
        'button:not([hidden]):not(:disabled)'
    );

    if (firstButton) {
        firstButton.focus();
    }
}


// Update round, score, and lives

function updateGameStatus() {
    endlessStatus.hidden = mode !== 'Endless';

    if (mode === 'Standard') {
        roundDisplay.textContent =
            `Round ${round}/5 — ${difficulty}`;

    } else {
        roundDisplay.textContent =
            `Endless — ${difficulty} — Round ${round}`;

        endlessScore.textContent = `Score: ${score}`;

        hearts.forEach((heart, index) => {
            heart.classList.toggle('lost', index >= lives);
        });

        document.getElementById('hearts').setAttribute(
            'aria-label',
            `${lives} lives remaining`
        );
    }

    exitButton.textContent =
        mode === 'Endless' ? 'Save and exit' : 'Return to title';

    giveUpButton.hidden = mode !== 'Endless';
}


// Retrieve data from PokéAPI

async function getData(url) {
    if (cache.has(url)) {
        return cache.get(url);
    }

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error('API request failed');
    }

    const data = await response.json();

    cache.set(url, data);

    return data;
}


// Randomize an array

function shuffle(items) {
    const result = [...items];

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
}


// Format Pokémon and move names

function nameOf(name) {
    return name.replaceAll('-', ' ').toUpperCase();
}


// Calculate type effectiveness

function effectiveness(move, relations) {
    const type = move.type.name;

    let multiplier = 1;

    for (const relation of relations) {
        if (relation.no_damage_from.some(t => t.name === type)) {
            multiplier *= 0;

        } else if (relation.half_damage_from.some(t => t.name === type)) {
            multiplier *= 0.5;

        } else if (relation.double_damage_from.some(t => t.name === type)) {
            multiplier *= 2;
        }
    }

    return multiplier;
}


// Check whether a battle request is still active

function checkBattleRequest(request) {
    if (request !== battleRequest) {
        throw new Error('Battle request cancelled');
    }
}


// Generate a valid battle

async function makeBattle(request) {
    const requiredMoves = moveCount;
    const requiredTypes = enemyTypeCount;

    const ids = shuffle(
        Array.from({ length: 151 }, (_, i) => i + 1)
    );

    let enemy;

    // Find an enemy with the correct number of types

    for (const id of ids) {
        checkBattleRequest(request);

        const pokemon = await getData(api + 'pokemon/' + id);

        if (pokemon.types.length === requiredTypes) {
            enemy = pokemon;
            break;
        }
    }

    if (!enemy) {
        throw new Error('No opponent found');
    }

    checkBattleRequest(request);

    // Retrieve the enemy's type relationships

    const types = await Promise.all(
        enemy.types.map(t => getData(t.type.url))
    );

    const relations = types.map(t => t.damage_relations);

    // Find a player Pokémon with suitable moves

    for (const id of shuffle(ids)) {
        checkBattleRequest(request);

        if (id === enemy.id) {
            continue;
        }

        const player = await getData(api + 'pokemon/' + id);

        let correct;
        let wrong = [];

        const entries = shuffle(player.moves);

        // Retrieve moves in groups of six

        for (let i = 0; i < entries.length; i += 6) {
            checkBattleRequest(request);

            const batch = await Promise.all(
                entries.slice(i, i + 6).map(
                    entry => getData(entry.move.url)
                )
            );

            checkBattleRequest(request);

            for (const move of batch) {
                if (move.damage_class.name === 'status' || !move.power) {
                    continue;
                }

                const multiplier = effectiveness(move, relations);

                if (multiplier > 1) {
                    if (!correct) {
                        correct = { move, multiplier };
                    }

                } else {
                    wrong.push({ move, multiplier });
                }
            }

            // Ensure exactly one move is super effective

            if (correct && wrong.length >= requiredMoves - 1) {
                const choices = [
                    correct,
                    ...wrong.slice(0, requiredMoves - 1)
                ];

                return {
                    player,
                    enemy,
                    choices: shuffle(choices)
                };
            }
        }
    }

    throw new Error('No suitable moves found');
}


// Display a Pokémon on the battlefield

function showPokemon(pokemon, side) {
    document.getElementById(side + '-name').textContent =
        nameOf(pokemon.name);

    const typeBox = document.getElementById(side + '-type');

    typeBox.replaceChildren();

    for (const entry of pokemon.types) {
        const typeName = entry.type.name;

        typeBox.append(createTypeLabel(typeName, 20));
    }

    const img = document.getElementById(side + '-sprite');

    const view = side === 'player'
        ? 'back_default'
        : 'front_default';

    const gba =
        pokemon.sprites.versions?.['generation-iii']?.['firered-leafgreen'];

    img.src =
        gba?.[view] ||
        pokemon.sprites[view] ||
        pokemon.sprites.front_default;

    img.alt = nameOf(pokemon.name) +
        (side === 'player' ? ' battle sprite' : ' opponent sprite');

    img.classList.remove('fainted');
    img.hidden = false;
}


// Clear the previous battle

function clearBattle() {
    movesBox.replaceChildren();

    for (const side of ['player', 'enemy']) {
        document.getElementById(side + '-sprite').hidden = true;

        document.getElementById(side + '-name').textContent = '—';

        document.getElementById(side + '-type').replaceChildren();
    }

    document.getElementById('enemy-hp').style.width = '100%';

    document.getElementById('enemy-sprite')
        .classList.remove('fainted');
}


// Display a battle and its move buttons

function displayBattle(battle) {
    movesBox.replaceChildren();

    showPokemon(battle.player, 'player');
    showPokemon(battle.enemy, 'enemy');

    document.getElementById('enemy-hp').style.width = '100%';

    message.textContent =
        `What will ${nameOf(battle.player.name)} do?`;

    for (let i = 0; i < battle.choices.length; i++) {
        const choice = battle.choices[i];

        const button = document.createElement('button');

        button.type = 'button';
        button.textContent = nameOf(choice.move.name);

        const typeName = choice.move.type.name;

        const type = createTypeLabel(typeName, 26);

        type.classList.add('move-type');

        button.append(type);

        button.addEventListener('click', () => {
            answer(i);
        });

        movesBox.append(button);
    }
}


// Load the next round

async function loadRound() {
    stopCry();

    const request = ++battleRequest;

    answered = false;
    retry = false;

    selectedAnswer = null;
    currentBattle = null;

    next.hidden = true;
    resultButtons.hidden = true;

    battlefield.hidden = false;
    exitControls.hidden = false;

    clearBattle();

    updateGameStatus();

    message.textContent = 'Loading Pokémon...';

    // Save progress even if the player exits while loading

    if (mode === 'Endless') {
        saveEndlessRun();
    }

    try {
        const battle = await makeBattle(request);

        if (request !== battleRequest || game.hidden) {
            return;
        }

        currentBattle = battle;

        displayBattle(battle);

        if (mode === 'Endless') {
            updateEndlessRecords();
            saveEndlessRun();
        }

    } catch (error) {
        if (request !== battleRequest || game.hidden) {
            return;
        }

        message.textContent =
            'Unable to load Pokémon. Please try again.';

        retry = true;

        next.textContent = 'Retry';
        next.hidden = false;
    }
}


// Display the result of an answer

function displayAnswer(playSound) {
    const battle = currentBattle;

    const choice = battle.choices[selectedAnswer];

    const correct = battle.choices.find(
        c => c.multiplier > 1
    );

    const buttons = movesBox.querySelectorAll('button');

    buttons.forEach((button, index) => {
        button.disabled = true;

        if (battle.choices[index].multiplier > 1) {
            button.classList.add('correct');
        }
    });

    if (choice.multiplier > 1) {
        message.textContent =
            `It's super effective! ${nameOf(battle.enemy.name)} fainted!`;

        document.getElementById('enemy-hp').style.width = '0%';

        document.getElementById('enemy-sprite')
            .classList.add('fainted');

        if (playSound) {
            playFaintCry(battle.enemy);
        }

    } else {
        buttons[selectedAnswer].classList.add('incorrect');

        let result;

        if (choice.multiplier === 0) {
            result = 'It has no effect.';

        } else if (choice.multiplier < 1) {
            result = "It's not very effective.";

        } else {
            result = 'It deals normal damage.';
        }

        const enemyTypes = battle.enemy.types.map(
            t => nameOf(t.type.name)
        ).join(' / ');

        message.textContent =
            `${result} ${nameOf(correct.move.name)} ` +
            `(${nameOf(correct.move.type.name)}) deals ` +
            `${correct.multiplier}x damage against ${enemyTypes}.`;
    }

    if (
        (mode === 'Standard' && round === 5) ||
        (mode === 'Endless' && lives === 0)
    ) {
        next.textContent = 'See score';

    } else {
        next.textContent = 'Next round';
    }

    next.hidden = false;
    next.focus();
}


// Check the player's answer

function answer(index) {
    if (answered || finished || !currentBattle || game.hidden) {
        return;
    }

    answered = true;

    selectedAnswer = index;

    const choice = currentBattle.choices[index];

    const isCorrect = choice.multiplier > 1;

    if (isCorrect) {
        score++;

    } else if (mode === 'Endless') {
        lives--;
    }

    recordAnswer(isCorrect);

    updateGameStatus();

    displayAnswer(true);

    if (mode === 'Endless' && lives === 0) {
        exitControls.hidden = true;
    }
}


// Configure the selected difficulty

function setDifficulty(selectedDifficulty) {
    difficulty = selectedDifficulty;

    if (difficulty === 'Easy') {
        moveCount = 2;
        enemyTypeCount = 1;

    } else if (difficulty === 'Normal') {
        moveCount = 4;
        enemyTypeCount = 1;

    } else if (difficulty === 'Hard') {
        moveCount = 4;
        enemyTypeCount = 2;
    }
}


// Start a new game

function startGame(selectedDifficulty, gameMode) {
    if (gameMode === 'Endless' && records.savedEndless) {
        const confirmed = confirm(
            'Starting a new Endless run will replace your saved run. Continue?'
        );

        if (!confirmed) {
            return;
        }
    }

    stopCry();

    battleRequest++;

    mode = gameMode;

    setDifficulty(selectedDifficulty);

    round = 1;
    score = 0;
    lives = 3;

    finished = false;
    retry = false;
    answered = false;

    currentBattle = null;
    selectedAnswer = null;

    resultButtons.hidden = true;
    next.hidden = true;

    battlefield.hidden = false;
    exitControls.hidden = false;

    if (mode === 'Endless') {
        records.savedEndless = null;
    }

    if (!muted) {
        initializeAudio();
    }

    showScreen(game);

    loadRound();
}


// Resume a saved Endless run

function resumeEndless() {
    const saved = records.savedEndless;

    if (!validEndlessSave(saved)) {
        records.savedEndless = null;

        saveRecords();
        updateResumeButton();

        return;
    }

    stopCry();

    battleRequest++;

    mode = 'Endless';

    setDifficulty(saved.difficulty);

    round = saved.round;
    score = saved.score;
    lives = saved.lives;

    answered = saved.answered;
    selectedAnswer = saved.selectedAnswer;

    currentBattle = saved.battle;

    finished = false;
    retry = false;

    battlefield.hidden = false;
    exitControls.hidden = false;
    resultButtons.hidden = true;
    next.hidden = true;

    if (!muted) {
        initializeAudio();
    }

    showScreen(game);

    updateGameStatus();

    if (currentBattle) {
        displayBattle(currentBattle);

        if (answered) {
            displayAnswer(false);

        } else {
            const firstMove = movesBox.querySelector('button');

            if (firstMove) {
                firstMove.focus();
            }
        }

    } else {
        loadRound();
    }
}


// End the current game and display its score

function finishGame() {
    stopCry();

    battleRequest++;

    finished = true;

    if (mode === 'Endless') {
        updateEndlessRecords();

        records.savedEndless = null;

        saveRecords();

        message.textContent = `Final score: ${score}`;

    } else {
        message.textContent = `Score: ${score}/5`;
    }

    movesBox.replaceChildren();

    battlefield.hidden = true;
    endlessStatus.hidden = true;
    exitControls.hidden = true;

    next.hidden = true;
    resultButtons.hidden = false;

    updateResumeButton();

    document.getElementById('play-again').focus();
}


// Exit the current game

function exitGame() {
    if (mode === 'Endless') {
        const saved = saveEndlessRun();

        if (!saved) {
            const confirmed = confirm(
                'Unable to save to browser storage. Return to title anyway?'
            );

            if (!confirmed) {
                return;
            }
        }

        showScreen(titleMenu);

    } else {
        const confirmed = confirm(
            'Return to the title screen? Your current game will end.'
        );

        if (confirmed) {
            showScreen(titleMenu);
        }
    }
}


// Give up an Endless run

function giveUp() {
    if (mode !== 'Endless' || finished) {
        return;
    }

    const confirmed = confirm(
        'Give up this Endless run? You will not be able to resume it.'
    );

    if (confirmed) {
        finishGame();
    }
}


// Advance the game

next.addEventListener('click', () => {
    stopCry();

    if (retry) {
        loadRound();
        return;
    }

    if (!answered || finished) {
        return;
    }

    if (mode === 'Standard' && round === 5) {
        finishGame();

    } else if (mode === 'Endless' && lives === 0) {
        finishGame();

    } else {
        round++;

        loadRound();
    }
});


// Play again with the same mode and difficulty

document.getElementById('play-again').addEventListener('click', () => {
    startGame(difficulty, mode);
});


// Return to title after finishing a game

document.getElementById('result-title').addEventListener('click', () => {
    showScreen(titleMenu);
});


// Exit and give up buttons

exitButton.addEventListener('click', exitGame);

giveUpButton.addEventListener('click', giveUp);


// How to Play button

howToPlayButton.addEventListener('click', () => {
    markInstructionsRead();

    showScreen(instructionsMenu);
});


// Title screen buttons

document.getElementById('play').addEventListener('click', () => {
    if (!muted) {
        initializeAudio();
    }

    showScreen(modeMenu);
});

resumeButton.addEventListener('click', resumeEndless);

document.getElementById('records-button').addEventListener('click', () => {
    showRecords();
    showScreen(recordsMenu);
});


// Game mode selection

document.getElementById('standard').addEventListener('click', () => {
    selectedMode = 'Standard';

    showScreen(difficultyMenu);
});

document.getElementById('endless').addEventListener('click', () => {
    selectedMode = 'Endless';

    showScreen(difficultyMenu);
});


// Difficulty selection

document.getElementById('easy').addEventListener('click', () => {
    startGame('Easy', selectedMode);
});

document.getElementById('normal').addEventListener('click', () => {
    startGame('Normal', selectedMode);
});

document.getElementById('hard').addEventListener('click', () => {
    startGame('Hard', selectedMode);
});


// Back buttons

document.getElementById('instructions-back').addEventListener('click', () => {
    showScreen(titleMenu);
});

document.getElementById('mode-back').addEventListener('click', () => {
    showScreen(titleMenu);
});

document.getElementById('difficulty-back').addEventListener('click', () => {
    showScreen(modeMenu);
});

document.getElementById('records-back').addEventListener('click', () => {
    showScreen(titleMenu);
});


// Reset records button

document.getElementById('reset-records').addEventListener('click', () => {
    resetRecords();
});


// Initialize the title screen

updateResumeButton();

loadInstructionsStatus();

loadTitleBattle();
