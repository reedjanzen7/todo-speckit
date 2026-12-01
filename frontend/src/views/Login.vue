<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const router = useRouter();
const form = ref(null);
const username = ref("");
const password = ref("");
const loading = ref(false);
const errorMessage = ref("");

const usernameRules = [(value) => !!value?.trim() || "Username is required."];
const passwordRules = [(value) => !!value?.trim() || "Password is required."];

async function submit() {
  errorMessage.value = "";
  const result = await form.value.validate();
  const valid = typeof result === "boolean" ? result : result.valid;
  if (!valid) {
    return;
  }

  loading.value = true;
  try {
    const response = await authServices.loginUser({
      username: username.value.trim(),
      password: password.value,
    });
    Utils.setStore("user", response.data);
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    await router.push({ name: "home" });
  } catch (error) {
    errorMessage.value =
      error.response?.data?.message || "Invalid username or password.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <v-container class="fill-height" fluid>
    <v-row align="center" justify="center">
      <v-col cols="12" sm="8" md="5" lg="4">
        <v-card class="pa-6">
          <h1 class="text-h5 mb-6">Sign in</h1>
          <v-alert v-if="errorMessage" type="error" class="mb-4">
            {{ errorMessage }}
          </v-alert>
          <v-form ref="form" @submit.prevent="submit">
            <v-text-field
              v-model="username"
              name="username"
              label="Username"
              autocomplete="username"
              :rules="usernameRules"
            />
            <v-text-field
              v-model="password"
              name="password"
              label="Password"
              type="password"
              autocomplete="current-password"
              :rules="passwordRules"
            />
            <v-btn
              type="submit"
              color="primary"
              variant="elevated"
              class="oc-cta"
              :loading="loading"
              block
            >
              Sign in
            </v-btn>
          </v-form>
          <v-btn class="mt-4 px-0" variant="text" color="secondary" :to="{ name: 'register' }">
            Create an account
          </v-btn>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>
