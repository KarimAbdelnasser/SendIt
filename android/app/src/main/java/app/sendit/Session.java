package app.sendit;

import android.content.Context;
import android.content.SharedPreferences;

/** Token and current user, kept in private preferences. */
public final class Session {
    private final SharedPreferences prefs;

    public Session(Context c) {
        prefs = c.getApplicationContext().getSharedPreferences("sendit", Context.MODE_PRIVATE);
    }

    public String token() { return prefs.getString("token", null); }
    public String userId() { return prefs.getString("user_id", null); }
    public String displayName() { return prefs.getString("display_name", ""); }
    public String username() { return prefs.getString("username", ""); }

    public void save(String token, String userId, String displayName, String username) {
        prefs.edit()
                .putString("token", token)
                .putString("user_id", userId)
                .putString("display_name", displayName)
                .putString("username", username)
                .apply();
    }

    /** After the profile is edited, so the header shows the new name without a reload. */
    public void updateProfile(String displayName, String username) {
        prefs.edit()
                .putString("display_name", displayName)
                .putString("username", username)
                .apply();
    }

    public void clear() { prefs.edit().clear().apply(); }
}
