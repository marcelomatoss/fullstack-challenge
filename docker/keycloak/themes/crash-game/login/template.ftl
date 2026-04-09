<#import "field.ftl" as field>
<#import "footer.ftl" as loginFooter>

<#macro username>
  <#assign label>
    <#if !realm.loginWithEmailAllowed>${msg("username")}<#elseif !realm.registrationEmailAsUsername>${msg("usernameOrEmail")}<#else>${msg("email")}</#if>
  </#assign>
  <@field.group name="username" label=label>
    <div class="kc-input-group">
      <div class="kc-input-group-item kc-fill">
        <span class="kc-input-readonly">
          <input id="kc-attempted-username" value="${auth.attemptedUsername}" readonly>
        </span>
      </div>
      <div class="kc-input-group-item">
        <button id="reset-login" class="kc-password-toggle" type="button"
              aria-label="${msg('restartLoginTooltip')}" onclick="location.href='${url.loginRestartFlowUrl}'">
            ↺
        </button>
      </div>
    </div>
  </@field.group>
</#macro>

<#macro registrationLayout bodyClass="" displayInfo=false displayMessage=true displayRequiredFields=false>
<!DOCTYPE html>
<html lang="${lang}">
<head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${msg("loginTitle",(realm.displayName!''))}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet">
    <#if properties.styles?has_content>
        <#list properties.styles?split(' ') as style>
            <link href="${url.resourcesPath}/${style}" rel="stylesheet"/>
        </#list>
    </#if>
    <script type="module" src="${url.resourcesPath}/js/passwordVisibility.js"></script>
    <script type="module">
        <#outputformat "JavaScript">
        import { startSessionPolling } from "${url.resourcesPath}/js/authChecker.js";
        startSessionPolling(${url.ssoLoginInOtherTabsUrl?c});
        </#outputformat>
    </script>
</head>

<body>
  <div class="cg-bg">
    <div class="cg-bg-glow cg-bg-glow-1"></div>
    <div class="cg-bg-glow cg-bg-glow-2"></div>
    <div class="cg-bg-grid"></div>
  </div>

  <div class="cg-page">
    <!-- LEFT SIDE: Branding -->
    <div class="cg-branding">
      <div class="cg-logo">
        <div class="cg-logo-icon">🚀</div>
        <div>
          <div class="cg-logo-sub">Bem-vindo ao</div>
          <div class="cg-logo-title"><span class="cg-green">JUNGLE</span> CRASH</div>
        </div>
      </div>

      <div class="cg-tagline">
        Aposte, acelere,<br>
        <span class="cg-gradient-text">cash out a tempo.</span>
      </div>

      <div class="cg-features">
        <div class="cg-feature">
          <div class="cg-feature-icon">⚡</div>
          <span>Resultados em tempo real</span>
        </div>
        <div class="cg-feature">
          <div class="cg-feature-icon">🔒</div>
          <span>Algoritmo provably fair</span>
        </div>
        <div class="cg-feature">
          <div class="cg-feature-icon">📈</div>
          <span>Cash out automático</span>
        </div>
      </div>

      <div class="cg-stats">
        <div class="cg-stat">
          <div class="cg-stat-value cg-green">100x</div>
          <div class="cg-stat-label">Mult. Máximo</div>
        </div>
        <div class="cg-stat">
          <div class="cg-stat-value cg-orange">R$1</div>
          <div class="cg-stat-label">Aposta Mín.</div>
        </div>
        <div class="cg-stat">
          <div class="cg-stat-value cg-blue">96%</div>
          <div class="cg-stat-label">RTP</div>
        </div>
      </div>
    </div>

    <!-- RIGHT SIDE: Login Card -->
    <div class="cg-card-wrapper">
      <div class="cg-card">
        <!-- Card header -->
        <div class="cg-card-header">
          <div class="cg-card-icon">🚀</div>
          <h1 class="cg-card-title"><#nested "header"></h1>
          <p class="cg-card-sub">Use suas credenciais para acessar</p>
        </div>

        <!-- Alert messages -->
        <#if displayMessage && message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
          <div class="cg-alert cg-alert-${(message.type = 'error')?then('danger', message.type)}">
            ${message.summary}
          </div>
        </#if>

        <!-- Username shown -->
        <#if auth?has_content && auth.showUsername() && !auth.showResetCredentials()>
          <div class="cg-form-group">
            <@username />
          </div>
        </#if>

        <!-- Main form -->
        <#nested "form">

        <!-- Try another way -->
        <#if auth?has_content && auth.showTryAnotherWayLink()>
          <form id="kc-select-try-another-way-form" action="${url.loginAction}" method="post">
            <input type="hidden" name="tryAnotherWay" value="on"/>
            <a href="javascript:document.forms['kc-select-try-another-way-form'].requestSubmit()" class="cg-link">
              ${msg("doTryAnotherWay")}
            </a>
          </form>
        </#if>

        <!-- Social providers -->
        <#nested "socialProviders">

        <!-- Info -->
        <#if displayInfo>
          <div class="cg-info">
            <#nested "info">
          </div>
        </#if>

        <!-- Footer -->
        <div class="cg-footer-note">
          Ambiente de demonstração com dinheiro virtual.
        </div>
      </div>
    </div>
  </div>
</body>
</html>
</#macro>
