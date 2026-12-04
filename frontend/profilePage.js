import { getProfile, saveProfile } from './profile.js'

const PHOTO_SIZE = 320;
const USERNAME_REGEX = /^[\p{L}\p{N}_ -]*$/u;

const page = document.getElementById("profile");
const photoInput = document.getElementById("photo-input");
const photoButton = document.getElementById("btn-photo");
const photoImage = document.getElementById("photo-image");
const photoHint = document.getElementById("photo-hint");
const photoError = document.getElementById("photo-error");
const forms = page.querySelectorAll("form[data-field]");
const usernameForm = page.querySelector('form[data-field="username"]');

let profile = null;
let editing = null;

// Regresa el mensaje de error, o "" si el valor es válido
function checkUsername(value){
    if (USERNAME_REGEX.test(value)){
        return "";
    }
    return "Usa solo letras y números";
}

function displayValue(field){
    if (profile[field]){
        return profile[field];
    }
    return "USUARIO";
}

function render(){
    for (const form of forms){
        const field = form.dataset.field;
        const value = form.querySelector(".field-value");
        value.textContent = displayValue(field);
        value.classList.toggle("is-empty", !profile[field]);
    }

    if (profile.photo){
        photoImage.hidden = false;
        photoImage.src = profile.photo;
        photoHint.textContent = "CAMBIAR FOTO";
        photoButton.classList.add("has-photo");
    }else{
        photoImage.hidden = true;
        photoHint.textContent = "AGREGAR FOTO";
        photoButton.classList.remove("has-photo");
    }
}

function setEditing(form, isEditing){
    form.querySelector(".field-value").hidden = isEditing;
    form.querySelector(".field-input").hidden = !isEditing;
    form.querySelector(".field-error").textContent = "";

    const button = form.querySelector(".field-button");
    if (button){
        if (isEditing){
            button.textContent = "Guardar";
        }else{
            button.textContent = button.dataset.label;
        }
    }

    if (isEditing){
        editing = form;
    }else{
        editing = null;
    }
}

function cancelEdit(){
    if (editing){
        setEditing(editing, false);
    }
}

function startEdit(form){
    cancelEdit();
    const input = form.querySelector(".field-input");
    input.value = profile[form.dataset.field];
    setEditing(form, true);
    input.focus();
    input.select();
}

async function saveEdit(form){
    const input = form.querySelector(".field-input");
    const value = input.value.trim().toUpperCase();

    const error = checkUsername(value);
    if (error){
        form.querySelector(".field-error").textContent = error;
        input.focus();
        return;
    }

    setEditing(form, false);
    profile = await saveProfile({ username: value });
    render();
}

for (const form of forms){
    form.addEventListener("submit", evt => {
        evt.preventDefault();
        if (editing === form){
            saveEdit(form);
        }else{
            startEdit(form);
        }
    });
}

// El nombre no tiene botón de guardar: se guarda al hacer clic fuera
usernameForm.querySelector(".field-input").addEventListener("blur", evt => {
    if (editing !== usernameForm){
        return;
    }

    const error = checkUsername(evt.target.value.trim());
    if (error){
        cancelEdit();
    }else{
        saveEdit(usernameForm);
    }
});

page.addEventListener("keydown", evt => {
    evt.stopPropagation(); // escribir aquí no debe mover piezas
    if (evt.key === "Escape"){
        cancelEdit();
    }
});

// Recorta la imagen a un cuadrado pequeño para que quepa en el almacenamiento del navegador
async function readPhoto(file){
    const image = await createImageBitmap(file);
    const side = Math.min(image.width, image.height);
    const left = (image.width - side) / 2;
    const top = (image.height - side) / 2;

    const canvas = document.createElement("canvas");
    canvas.width = PHOTO_SIZE;
    canvas.height = PHOTO_SIZE;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#D9D9D9"; // fondo para imágenes transparentes
    ctx.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
    ctx.drawImage(image, left, top, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
    image.close();

    return canvas.toDataURL("image/jpeg", 0.85);
}

photoButton.addEventListener("click", () => {
    photoInput.click();
});

photoInput.addEventListener("change", async () => {
    const file = photoInput.files[0];
    photoInput.value = ""; // para poder elegir el mismo archivo otra vez
    if (!file){
        return;
    }

    photoError.textContent = "";
    try{
        const photo = await readPhoto(file);
        profile = await saveProfile({ photo });
        render();
    }catch{
        photoError.textContent = "No se pudo usar esa imagen. Prueba con JPG o PNG.";
    }
});

export async function showProfile(){
    cancelEdit();
    photoError.textContent = "";
    profile = await getProfile();
    render();
}
