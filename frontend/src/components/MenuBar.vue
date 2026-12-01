<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import userServices from "../services/userServices.js";
import Utils from "../config/utils.js";
import { emailRules } from "../config/validation.js";

const router = useRouter();
const profile = ref(Utils.getStore("user"));
const menuOpen = ref(false);
const editOpen = ref(false);
const loading = ref(false);
const saving = ref(false);
const errorMessage = ref("");
const form = ref(null);
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");

const fullName = computed(() => [profile.value?.fName, profile.value?.lName].filter(Boolean).join(" "));
const nameRules = (label) => [(value) => !!value?.trim() || `${label} is required.`];
const passwordRules = [(value) => !value || value.length >= 8 || "Password must be at least 8 characters."];
const confirmPasswordRules = [(value) => (value || "") === password.value || "Passwords do not match."];

function refreshProfile() {
  profile.value = Utils.getStore("user");
}

function applyProfile(user) {
  fName.value = user?.fName ?? "";
  lName.value = user?.lName ?? "";
  email.value = user?.email ?? "";
  username.value = user?.username ?? "";
}

async function showProfile() {
  menuOpen.value = true;
  const stored = Utils.getStore("user");
  if (!stored?.userId) {
    return;
  }

  try {
    const response = await userServices.getUser(stored.userId);
    const nextUser = {
      ...stored,
      userId: response.data.id,
      fName: response.data.fName,
      lName: response.data.lName,
      email: response.data.email,
      username: response.data.username,
      role: response.data.role,
    };
    Utils.setStore("user", nextUser);
    profile.value = nextUser;
  } catch {
    // Keep the session values already shown in the menu.
  }
}

async function openEdit() {
  const stored = Utils.getStore("user");
  applyProfile(stored);
  password.value = "";
  confirmPassword.value = "";
  errorMessage.value = "";
  menuOpen.value = false;
  editOpen.value = true;

  if (!stored?.userId) {
    return;
  }

  try {
    const response = await userServices.getUser(stored.userId);
    if (editOpen.value) {
      applyProfile(response.data);
    }
  } catch {
    // Keep the session values already shown in the form.
  }
}

function cancelEdit() {
  editOpen.value = false;
  errorMessage.value = "";
}

async function saveProfile() {
  errorMessage.value = "";
  const result = await form.value.validate();
  const valid = typeof result === "boolean" ? result : result.valid;
  if (!valid) {
    return;
  }

  const stored = Utils.getStore("user");
  const payload = {
    fName: fName.value.trim(),
    lName: lName.value.trim(),
    email: email.value.trim(),
    username: username.value.trim(),
  };
  if (password.value) {
    payload.password = password.value;
  }

  saving.value = true;
  try {
    const response = await userServices.updateUser(stored.userId, payload);
    const nextUser = {
      ...stored,
      userId: response.data.id,
      fName: response.data.fName,
      lName: response.data.lName,
      email: response.data.email,
      username: response.data.username,
      role: response.data.role,
    };
    Utils.setStore("user", nextUser);
    profile.value = nextUser;
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    editOpen.value = false;
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Unable to update profile.";
  } finally {
    saving.value = false;
  }
}

async function logOut() {
  loading.value = true;
  menuOpen.value = false;
  try {
    await authServices.logoutUser();
  } catch {
    // Local session is cleared even when the server cannot be reached.
  }
  Utils.removeItem("user");
  profile.value = null;
  window.dispatchEvent(new CustomEvent("user-logged-out"));
  await router.push({ name: "login" });
}

onMounted(() => {
  refreshProfile();
  window.addEventListener("user-logged-in", refreshProfile);
});

onUnmounted(() => {
  window.removeEventListener("user-logged-in", refreshProfile);
});
</script>

<template>
  <v-app-bar color="surface" flat>
    <v-spacer />
    <v-menu v-model="menuOpen" location="bottom end">
      <template #activator="{ props: menuProps }">
        <v-btn icon aria-label="Open profile" v-bind="menuProps" @click="showProfile">
          <v-icon>mdi-account-circle</v-icon>
        </v-btn>
      </template>
      <v-list min-width="240">
        <v-list-item>
          <v-list-item-title>{{ fullName }}</v-list-item-title>
          <v-list-item-subtitle>{{ profile?.username }}</v-list-item-subtitle>
          <v-list-item-subtitle>{{ profile?.email }}</v-list-item-subtitle>
        </v-list-item>
        <v-list-item>
          <v-btn color="primary" variant="elevated" class="oc-cta" @click="openEdit">Edit Profile</v-btn>
        </v-list-item>
        <v-list-item title="Log out" @click="logOut" />
      </v-list>
    </v-menu>

    <v-dialog v-model="editOpen" max-width="520">
      <v-card>
        <v-card-item>
          <v-card-title>Edit Profile</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-alert v-if="errorMessage" type="error" class="mb-4">{{ errorMessage }}</v-alert>
          <v-form ref="form" @submit.prevent="saveProfile">
            <v-text-field v-model="fName" name="fName" label="First name" :rules="nameRules('First name')" />
            <v-text-field v-model="lName" name="lName" label="Last name" :rules="nameRules('Last name')" />
            <v-text-field v-model="email" name="email" label="Email" :rules="emailRules" />
            <v-text-field v-model="username" name="username" label="Username" :rules="nameRules('Username')" />
            <v-text-field
              v-model="password"
              name="password"
              label="New password"
              type="password"
              :rules="passwordRules"
            />
            <v-text-field
              v-model="confirmPassword"
              name="confirmPassword"
              label="Confirm password"
              type="password"
              :rules="confirmPasswordRules"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" color="secondary" @click="cancelEdit">Cancel</v-btn>
          <v-btn color="primary" variant="elevated" class="oc-cta" :loading="saving" @click="saveProfile">
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-app-bar>
</template>
