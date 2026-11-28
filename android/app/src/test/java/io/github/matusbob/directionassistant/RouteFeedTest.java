package io.github.matusbob.directionassistant;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.Manifest;
import android.app.Application;
import android.app.Notification;
import android.content.Intent;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationManager;
import android.os.Looper;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.android.controller.ServiceController;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.SensorEventBuilder;
import org.robolectric.shadows.ShadowSensor;

/** Version 1.3: route navigation of the web app keeps getting GPS and compass with the screen locked. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35)
public class RouteFeedTest {
    private Application app;
    private Sensor rotationSensor;
    private final List<String> got = new ArrayList<>();

    private final DirectionService.FeedListener feed = new DirectionService.FeedListener() {
        @Override public void onFix(double lat, double lon, float accuracy, float speed, float bearing, long timeMs) { got.add("fix " + lat + "," + lon + " " + accuracy); }
        @Override public void onHeading(float heading) { got.add("heading " + Math.round(heading)); }
        @Override public void onFeedStopRequested() { got.add("stop"); }
    };

    @Before
    public void setUp() throws Exception {
        java.lang.reflect.Field f = DirectionService.class.getDeclaredField("status");
        f.setAccessible(true);
        f.set(null, null);
        app = RuntimeEnvironment.getApplication();
        app.getSharedPreferences(Prefs.FILE, 0).edit().clear().commit();
        rotationSensor = ShadowSensor.newInstance(Sensor.TYPE_ROTATION_VECTOR);
        shadowOf(app.getSystemService(SensorManager.class)).addSensor(rotationSensor);
        shadowOf(app.getSystemService(LocationManager.class)).setProviderEnabled(LocationManager.GPS_PROVIDER, true);
        Updater.executor = Runnable::run;
        Updater.net = url -> { throw new java.io.IOException("offline"); };
    }

    @After
    public void tearDown() {
        DirectionService.clearFeedListener(feed);
        DirectionService.setListener(null);
    }

    private SensorEvent facing(float h) {
        double a = Math.toRadians(-h) / 2;
        return SensorEventBuilder.newBuilder().setSensor(rotationSensor)
                .setValues(new float[] {0, 0, (float) Math.sin(a), (float) Math.cos(a)}).setTimestamp(System.nanoTime()).build();
    }

    private Intent action(String a) {
        return new Intent(app, DirectionService.class).setAction(a);
    }

    private String title(DirectionService s) {
        Notification n = shadowOf(app.getSystemService(android.app.NotificationManager.class)).getNotification(1);
        if (n == null) n = shadowOf(s).getLastForegroundNotification();
        return n.extras.getCharSequence(Notification.EXTRA_TITLE).toString();
    }

    @Test
    public void gpsAndCompassGoToThePageUntilStop() {
        shadowOf(app).grantPermissions(Manifest.permission.ACCESS_FINE_LOCATION);
        DirectionService.setFeedListener(feed);
        ServiceController<DirectionService> c = Robolectric.buildService(DirectionService.class,
                action(DirectionService.ACTION_FEED_START).putExtra(DirectionService.EXTRA_TEXT, "Domov - stanica"));
        DirectionService s = c.create().startCommand(0, 1).get();
        assertTrue(DirectionService.feeding());
        Notification n = shadowOf(s).getLastForegroundNotification();
        assertNotNull("a foreground service: keeps running with the screen locked", n);
        assertEquals("Domov - stanica", n.extras.getCharSequence(Notification.EXTRA_TITLE).toString());
        assertEquals("Navigating: Domov - stanica", n.extras.getCharSequence(Notification.EXTRA_TEXT).toString());
        assertEquals("only Stop", 1, n.actions.length);
        assertEquals("Stop", n.actions[0].title.toString());
        assertFalse("location listened to", shadowOf(app.getSystemService(LocationManager.class)).getLocationUpdateListeners().isEmpty());

        // Compass: at most every 100 ms, the heading the phone faces
        for (int i = 0; i < 50; i++) {
            s.onSensorChanged(facing(90));
            shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(20));
        }
        long headings = got.stream().filter(g -> g.startsWith("heading")).count();
        assertTrue("about 10 a second: " + headings, headings >= 7 && headings <= 11);
        assertEquals("heading 90", got.get(got.size() - 1));

        Location l = new Location(LocationManager.GPS_PROVIDER);
        l.setLatitude(47.98);
        l.setLongitude(18.16);
        l.setAccuracy(4);
        s.onLocationChanged(l);
        assertEquals("fix 47.98,18.16 4.0", got.get(got.size() - 1));

        // The page's state on the lock screen
        c.withIntent(action(DirectionService.ACTION_FEED_STATUS).putExtra(DirectionService.EXTRA_TEXT, "Ďalej: Lavička, 40 m")).startCommand(0, 2);
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(1100));
        assertEquals("Ďalej: Lavička, 40 m", title(s));

        // Set direction in a notification left over means nothing during a route; the straight line doesn't start
        c.withIntent(action(DirectionService.ACTION_SET_DIRECTION)).startCommand(0, 3);
        assertTrue(DirectionService.feeding());
        assertFalse(DirectionService.currentStatus() != null && DirectionService.currentStatus().running);

        // Stop in the notification: the page is told, and the service ends
        c.withIntent(action(DirectionService.ACTION_STOP)).startCommand(0, 4);
        assertEquals("stop", got.get(got.size() - 1));
        assertFalse(DirectionService.feeding());
        assertTrue(shadowOf(s).isForegroundStopped());
        assertTrue(shadowOf(s).isStoppedBySelf());
        assertTrue("location no longer listened to", shadowOf(app.getSystemService(LocationManager.class)).getLocationUpdateListeners().isEmpty());
        int before = got.size();
        s.onSensorChanged(facing(10));
        assertEquals(before, got.size());
    }

    @Test
    public void routeFeedFromThePage() throws Exception {
        WebActivity a = Robolectric.buildActivity(WebActivity.class).setup().get();
        a.setTrustedForTest(true);
        // Without location it asks first
        assertTrue(a.bridge().startRouteFeed("Domov"));
        shadowOf(Looper.getMainLooper()).idle();
        String[] asked = shadowOf(a).getLastRequestedPermission().requestedPermissions;
        assertTrue(java.util.Arrays.asList(asked).contains(Manifest.permission.ACCESS_FINE_LOCATION));
        // Refused: the page is told (it ends the route, saying there's no GPS)
        a.onRequestPermissionsResult(15, asked, new int[asked.length]);
        shadowOf(Looper.getMainLooper()).idle();
        assertTrue(shadowOf(a.webView()).getLastEvaluatedJavascript().startsWith("window.__androidFeedFailed"));
        // Allowed
        shadowOf(app).grantPermissions(Manifest.permission.ACCESS_FINE_LOCATION);
        a.bridge().startRouteFeed("Domov");
        shadowOf(Looper.getMainLooper()).idle();
        Intent started = shadowOf(app).getNextStartedService();
        assertEquals(DirectionService.ACTION_FEED_START, started.getAction());
        assertEquals("Domov", started.getStringExtra(DirectionService.EXTRA_TEXT));

        a.onFix(47.98, 18.16, 5f, 1.2f, -1f, 1000L);
        shadowOf(Looper.getMainLooper()).idle();
        String js = shadowOf(a.webView()).getLastEvaluatedJavascript();
        assertTrue(js, js.startsWith("window.__androidFix && window.__androidFix({"));
        JSONObject o = new JSONObject(js.substring(js.indexOf('{'), js.lastIndexOf('}') + 1));
        assertEquals(47.98, o.getDouble("lat"), 1e-9);
        assertEquals(5, o.getDouble("acc"), 1e-6);
        assertTrue("no bearing", o.isNull("bearing"));
        a.onHeading(123.456f);
        shadowOf(Looper.getMainLooper()).idle();
        js = shadowOf(a.webView()).getLastEvaluatedJavascript();
        assertEquals("window.__androidHeading && window.__androidHeading({\"h\":123.5})", js);
        a.onFeedStopRequested();
        shadowOf(Looper.getMainLooper()).idle();
        assertTrue(shadowOf(a.webView()).getLastEvaluatedJavascript().startsWith("window.__androidFeedStop"));

        a.bridge().stopRouteFeed();
        shadowOf(Looper.getMainLooper()).idle();
        assertEquals(DirectionService.ACTION_FEED_STOP, shadowOf(app).getNextStartedService().getAction());
        // The route's state goes to the notification only while a route is followed
        a.bridge().routeStatus("Ďalej: Lavička");
        shadowOf(Looper.getMainLooper()).idle();
        assertEquals(null, shadowOf(app).getNextStartedService());
        // Beeps with the app's sound
        a.bridge().beep(1f, 600f, 150, true);
    }

    @Test
    public void noLocationNoFeed() {
        DirectionService.setFeedListener(feed);
        DirectionService s = Robolectric.buildService(DirectionService.class,
                action(DirectionService.ACTION_FEED_START).putExtra(DirectionService.EXTRA_TEXT, "x")).create().startCommand(0, 1).get();
        assertFalse(DirectionService.feeding());
        assertTrue(shadowOf(s).isStoppedBySelf());
    }
}
