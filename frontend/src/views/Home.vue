<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const router = useRouter();
const storedUser = Utils.getStore("user");
const firstName = storedUser?.fName ?? "";
const loading = ref(false);

async function signOut() {
  loading.value = true;
  try {
    await authServices.logoutUser();
  } catch {
    // Local session is cleared even when the server cannot be reached.
  }
  Utils.removeItem("user");
  window.dispatchEvent(new CustomEvent("user-logged-out"));
  await router.push({ name: "login" });
}
</script>

<template>
  <v-container class="fill-height" fluid>
    <v-row align="center" justify="center">
      <v-col cols="12" md="6">
        <v-card class="pa-8">
          <h1 class="text-h4 mb-6">Welcome, {{ firstName }}</h1>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="loading"
            @click="signOut"
          >
            Sign out
          </v-btn>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>
