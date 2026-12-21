import { ANALYTICS_SITE, ANALYTICS_VENTURE } from "./analytics-baked.ts";
import { CONSENT_KEY } from "./consent.ts";

const j = JSON.stringify;

/**
 * Inline bootstrap script for PostHog on Seasonally Living production hosts.
 * Exported so behavioral checks can execute it directly against stubbed globals.
 */
export function buildPostHogInitScript(key: string, host: string): string {
  return `
(function(){
var h=String(location.hostname||'').toLowerCase();
if(h!=='www.seasonallyliving.com'&&h!=='seasonallyliving.com')return;
try{if(localStorage.getItem(${j(CONSENT_KEY)})==='denied')return;}catch(e){}
!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
posthog.init(${j(key)},{api_host:${j(host)},defaults:'2025-05-24',autocapture:true,capture_pageview:'history_change',capture_pageleave:true,capture_performance:true,capture_exceptions:true,disable_session_recording:false,session_recording:{maskAllInputs:true},person_profiles:'identified_only',loaded:function(ph){if(ph&&typeof ph.opt_in_capturing==='function')ph.opt_in_capturing();}});
posthog.opt_in_capturing();
posthog.register({site:${j(ANALYTICS_SITE)},venture:${j(ANALYTICS_VENTURE)}});
})();
`;
}
