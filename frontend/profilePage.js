import {getProfile, saveProfile} from './profile.js'

const PHOTO_SIZE = 320;
const COUNTRY_CODES = "AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI KH CM CA CV CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW".split(" ");
const countryNames = new Intl.DisplayNames(["en"], { type: "region" });

const page = document.getElementById("profile");
const photoInput = document.getElementById("photo-input");
const photoButton = document.getElementById("btn-photo");
const photoImage = document.getElementById("photo-image");
const photoHint = document.getElementById("photo-hint");
const photoError = document.getElementById("photo-error");
const forms = [...page.querySelectorAll("form[data-field]")];

// Each check returns an error message, or "" when the value is fine
const checks = {
    username: value => /^[\p{L}\p{N}_ -]*$/u.test(value) ? "" : "Use only letters and numbers",
    email: (value, input) => input.validity.valid ? "" : "Write a valid email",
    phone: value => value === "" || (/^\+?[\d\s().-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, "")))
        ? "" : "Write a valid phone number",
    country: () => ""
};

let profile = null;
let editing = null; // the form being edited, only one at a time

const countrySelect = page.querySelector('select[name="country"]');
COUNTRY_CODES
    .map(code => ({ code, name: countryNames.of(code) }))
    .sort((a, b) => a.name.localeCompare(b.name))
    .forEach(({ code, name }) => countrySelect.add(new Option(name, code)));

function displayValue(field){
    const value = profile[field];
    if (field === "country" && value) return countryNames.of(value);
    if (field === "username") return value || "USERNAME";
    return value || "Not set";
}

function render(){
    document.getElementById("profile-id").textContent = profile.id;
    forms.forEach(form => {
        const value = form.querySelector(".field-value");
        value.textContent = displayValue(form.dataset.field);
        value.classList.toggle("is-empty", !profile[form.dataset.field]);
    });
    photoImage.hidden = !profile.photo;
    if (profile.photo) photoImage.src = profile.photo;
    photoHint.textContent = profile.photo ? "CHANGE PHOTO" : "ADD PHOTO";
    photoButton.classList.toggle("has-photo", Boolean(profile.photo));
}

function setEditing(form, isEditing){
    const button = form.querySelector(".field-button");
    form.querySelector(".field-value").hidden = isEditing;
    form.querySelector(".field-input").hidden = !isEditing;
    form.querySelector(".field-error").textContent = "";
    if (button) button.textContent = isEditing ? "Save" : button.dataset.label;
    editing = isEditing ? form : null;
}

function cancelEdit(){
    if (editing) setEditing(editing, false);
}

function startEdit(form){
    cancelEdit();
    const input = form.querySelector(".field-input");
    input.value = profile[form.dataset.field];
    setEditing(form, true);
    input.focus();
    if (input.select) input.select();
}

async function saveEdit(form){
    const field = form.dataset.field;
    const input = form.querySelector(".field-input");
    let value = input.value.trim();
    if (field === "username") value = value.toUpperCase();

    const error = checks[field](value, input);
    if (error){
        form.querySelector(".field-error").textContent = error;
        input.focus();
        return;
    }
    setEditing(form, false);
    profile = await saveProfile({ [field]: value });
    render();
}

forms.forEach(form => {
    form.addEventListener("submit", evt => {
        evt.preventDefault();
        if (editing === form) saveEdit(form);
        else startEdit(form);
    });
});

// The username has no Save button, so clicking outside saves it
const usernameForm = page.querySelector('form[data-field="username"]');
usernameForm.querySelector(".field-input").addEventListener("blur", evt => {
    if (editing !== usernameForm) return;
    if (checks.username(evt.target.value.trim())) cancelEdit();
    else saveEdit(usernameForm);
});

page.addEventListener("keydown", evt => {
    evt.stopPropagation(); // typing here must not move the game pieces
    if (evt.key === "Escape") cancelEdit();
});

// Crops the picture to a small square so it fits in the browser's storage
async function readPhoto(file){
    const image = await createImageBitmap(file);
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = PHOTO_SIZE;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#D9D9D9"; // behind transparent pictures
    ctx.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
    ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
    image.close();
    return canvas.toDataURL("image/jpeg", 0.85);
}

photoButton.addEventListener("click", () => photoInput.click());
photoInput.addEventListener("change", async () => {
    const file = photoInput.files[0];
    photoInput.value = ""; // so the same file can be chosen again
    if (!file) return;
    photoError.textContent = "";
    try{
        profile = await saveProfile({ photo: await readPhoto(file) });
        render();
    }catch{
        photoError.textContent = "That picture could not be used. Try a JPG or PNG.";
    }
});

export async function showProfile(){
    cancelEdit();
    photoError.textContent = "";
    profile = await getProfile();
    render();
}
