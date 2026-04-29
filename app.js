// Initialize Dexie database
const db = new Dexie('TagadaGymDB');
db.version(1).stores({
    workouts: '++id, type, date, exercises'
});

// Workout templates based on your trainer's plan
const workoutTemplates = {
    push: [
        'Barbell Bench Press (Flat)',
        'Incline Dumbbell Press',
        'Cable Flyes (High-to-Low)',
        'Overhead Press (Dumbbell or Barbell)',
        'Tricep Dips (Weighted if possible)',
        'Tricep Rope Pushdowns',
        'Overhead Tricep Extension'
    ],
    pull: [
        'Deadlifts (or Rack Pulls)',
        'Lat Pulldowns (Wide Grip)',
        'Seated Cable Rows (Close Grip)',
        'Face Pulls (Rear Delts)',
        'Barbell Bicep Curls',
        'Hammer Curls',
        'Incline Dumbbell Curls'
    ],
    legs: [
        'Barbell Back Squats',
        'Leg Press',
        'Romanian Deadlifts (RDLs)',
        'Leg Extensions (Quads)',
        'Leg Curls (Hamstrings)',
        'Standing Calf Raises',
        'Seated Calf Raises'
    ]
};

// Current workout state
let currentWorkout = {
    type: '',
    exercises: []
};

// DOM elements
const homeScreen = document.getElementById('home-screen');
const workoutScreen = document.getElementById('workout-screen');
const historyScreen = document.getElementById('history-screen');
const workoutTitle = document.getElementById('workout-title');
const exercisesContainer = document.getElementById('exercises-container');
const historyContainer = document.getElementById('history-container');

// Event listeners
document.querySelectorAll('.workout-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const workoutType = btn.dataset.workout;
        startWorkout(workoutType);
    });
});

document.getElementById('back-to-home').addEventListener('click', () => {
    showScreen('home');
});

document.getElementById('back-to-home-history').addEventListener('click', () => {
    showScreen('home');
});

document.getElementById('save-workout-btn').addEventListener('click', saveWorkout);

document.getElementById('view-history-btn').addEventListener('click', () => {
    loadHistory();
    showScreen('history');
});

// Functions
function showScreen(screen) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    if (screen === 'home') homeScreen.classList.add('active');
    if (screen === 'workout') workoutScreen.classList.add('active');
    if (screen === 'history') historyScreen.classList.add('active');
}

function startWorkout(type) {
    currentWorkout = {
        type: type,
        exercises: []
    };

    const titles = {
        push: 'Push Day: Chest & Triceps',
        pull: 'Pull Day: Back & Biceps',
        legs: 'Leg Day: Quads, Hams & Calves'
    };

    workoutTitle.textContent = titles[type];
    renderExercises(workoutTemplates[type]);
    showScreen('workout');
}

function renderExercises(exercises) {
    exercisesContainer.innerHTML = '';

    exercises.forEach((exercise, index) => {
        const exerciseDiv = document.createElement('div');
        exerciseDiv.className = 'exercise-item';
        exerciseDiv.innerHTML = `
            <h3>${exercise}</h3>
            <div class="sets-container" data-exercise-index="${index}">
                <div class="set-inputs">
                    <input type="number" placeholder="Reps" class="reps-input" min="1">
                    <input type="number" placeholder="Weight (kg)" class="weight-input" min="0" step="0.5">
                </div>
            </div>
            <button class="add-set-btn" data-exercise-index="${index}">+ Add Set</button>
        `;

        exercisesContainer.appendChild(exerciseDiv);

        // Add set button listener
        exerciseDiv.querySelector('.add-set-btn').addEventListener('click', (e) => {
            const idx = e.target.dataset.exerciseIndex;
            addSetInput(idx);
        });
    });
}

function addSetInput(exerciseIndex) {
    const container = document.querySelector(`[data-exercise-index="${exerciseIndex}"]`);
    const setDiv = document.createElement('div');
    setDiv.className = 'set-inputs';
    setDiv.innerHTML = `
        <input type="number" placeholder="Reps" class="reps-input" min="1">
        <input type="number" placeholder="Weight (kg)" class="weight-input" min="0" step="0.5">
    `;
    container.appendChild(setDiv);
}

async function saveWorkout() {
    const exercises = [];
    const exerciseItems = document.querySelectorAll('.exercise-item');

    exerciseItems.forEach((item, index) => {
        const exerciseName = item.querySelector('h3').textContent;
        const sets = [];
        const setInputs = item.querySelectorAll('.set-inputs');

        setInputs.forEach(setDiv => {
            const reps = setDiv.querySelector('.reps-input').value;
            const weight = setDiv.querySelector('.weight-input').value;

            if (reps && weight) {
                sets.push({
                    reps: parseInt(reps),
                    weight: parseFloat(weight)
                });
            }
        });

        if (sets.length > 0) {
            exercises.push({
                name: exerciseName,
                sets: sets
            });
        }
    });

    if (exercises.length === 0) {
        alert('Please log at least one set before saving!');
        return;
    }

    const workout = {
        type: currentWorkout.type,
        date: new Date().toISOString(),
        exercises: exercises
    };

    await db.workouts.add(workout);
    alert('Workout saved! 💪');
    showScreen('home');
}

async function loadHistory() {
    const workouts = await db.workouts.orderBy('date').reverse().toArray();

    if (workouts.length === 0) {
        historyContainer.innerHTML = '<div class="empty-state"><p>No workouts logged yet. Start crushing it! 💪</p></div>';
        return;
    }

    historyContainer.innerHTML = '';

    workouts.forEach(workout => {
        const date = new Date(workout.date);
        const formattedDate = date.toLocaleDateString('en-US', {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        const types = {
            push: 'Push Day',
            pull: 'Pull Day',
            legs: 'Leg Day'
        };

        const historyDiv = document.createElement('div');
        historyDiv.className = 'history-item';

        let exercisesHTML = '';
        workout.exercises.forEach(ex => {
            const setsText = ex.sets.map(s => `${s.reps}×${s.weight}kg`).join(', ');
            exercisesHTML += `<div><strong>${ex.name}:</strong> ${setsText}</div>`;
        });

        historyDiv.innerHTML = `
            <h3>${types[workout.type]}</h3>
            <div class="history-date">${formattedDate}</div>
            <div class="history-exercises">${exercisesHTML}</div>
        `;

        historyContainer.appendChild(historyDiv);
    });
}