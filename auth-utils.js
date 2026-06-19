const ENCRYPTION_KEY = "jenil_meesho_1808_secure_key";

function encrypt(t) {
  let e = "";
  for (let o = 0; o < t.length; o++) {
    e += String.fromCharCode(
      t.charCodeAt(o) ^ ENCRYPTION_KEY.charCodeAt(o % ENCRYPTION_KEY.length)
    );
  }
  return btoa(e);
}

function decrypt(t) {
  try {
    const e = atob(t);
    let o = "";

    for (let i = 0; i < e.length; i++) {
      o += String.fromCharCode(
        e.charCodeAt(i) ^ ENCRYPTION_KEY.charCodeAt(i % ENCRYPTION_KEY.length)
      );
    }

    return o;
  } catch {
    return null;
  }
}

export const Auth = {
  // No JWT needed for free version
  async getJwtToken() {
    return null;
  },

  async saveJwtToken() {
    return true;
  },

  // Everyone is authenticated
  async isAuthenticated() {
    return true;
  },

  // No login required
  async login() {
    return true;
  },

  // Optional logout
  logout: async () => {
    await chrome.storage.local.remove([
      "authToken",
      "userPlan",
      "tokenExpiry",
      "tokenChecksum",
      "isUnlimited",
      "jwtToken",
    ]);
    return true;
  },

  // Lifetime free access
  async checkLicense() {
    const token = encrypt("verified_user");
    const expiry = Number.MAX_SAFE_INTEGER;
    const checksum = btoa(token + expiry);

    await chrome.storage.local.set({
      authToken: token,
      userPlan: "free",
      tokenExpiry: expiry,
      tokenChecksum: checksum,
      isUnlimited: true,
    });

    return {
      success: true,
      plan: "free",
      unlimited: true,
    };
  },

  async revalidateSession() {
    return true;
  },

  async verifyIntegrity() {
    return true;
  },
};