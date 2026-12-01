<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";
import { emailRules } from "../config/validation.js";

const router = useRouter();
const form = ref(null);
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");
const loading = ref(false);
const errorMessage = ref("");

const requiredRule = (label) => [(value) => !!value?.trim() || `${label} is required.`];
const passwordRules = [
  (value) => !!value?.trim() || "Password is required.",
  (value) => (value && value.length >= 8) || "Password must be at least 8 characters.",
];
const confirmPasswordRules = [
  (value) => !!value?.trim() || "Password is required.",
  (value) => value === password.value || "Passwords do not match.",
];

async function submit() {
  errorMessage.value = "";
  const result = await form.value.validate();
  const valid = typeof result === "boolean" ? result : result.valid;
  if (!valid) {
    return;
  }

  loading.value = true;
  try {
    const response = await authServices.registerUser({
      fName: fName.value.trim(),
      lName: lName.value.trim(),
      email: email.value.trim(),
      username: username.value.trim(),
      password: password.value,
    });
    Utils.setStore("user", response.data);
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    await router.push({ name: "home" });
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Unable to create account.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <v-container class="fill-height" fluid>
    <v-row align="center" justify="center">
      <v-col cols="12" sm="8" md="6" lg="5">
        <v-card class="pa-6">
          <h1 class="text-h5 mb-6">Create account</h1>
          <v-alert v-if="errorMessage" type="error" class="mb-4">
            {{ errorMessage }}
          </v-alert>
          <v-form ref="form" @submit.prevent="submit">
            <v-text-field v-model="fName" name="fName" label="First name" :rules="requiredRule('First name')" />
            <v-text-field v-model="lName" name="lName" label="Last name" :rules="requiredRule('Last name')" />
            <v-text-field
              v-model="email"
              name="email"
              label="Email"
              type="email"
              autocomplete="email"
              :rules="emailRules"
            />
            <v-text-field
              v-model="username"
              name="username"
              label="Username"
              autocomplete="username"
              :rules="requiredRule('Username')"
            />
            <v-text-field
              v-model="password"
              name="password"
              label="Password"
              type="password"
              autocomplete="new-password"
              :rules="passwordRules"
            />
            <v-text-field
              v-model="confirmPassword"
              name="confirmPassword"
              label="Confirm password"
              type="password"
              autocomplete="new-password"
              :rules="confirmPasswordRules"
            />
            <v-btn
              type="submit"
              color="primary"
              variant="elevated"
              class="oc-cta"
              :loading="loading"
              block
            >
              Create account
            </v-btn>
          </v-form>
          <v-btn class="mt-4 px-0" variant="text" color="secondary" :to="{ name: 'login' }">
            Sign in
          </v-btn>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>
