<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=!messagesPerField.existsError('username','password') displayInfo=realm.password && realm.registrationAllowed && !registrationDisabled??; section>

    <#if section = "header">
        Entrar na sua conta
    <#elseif section = "form">
        <#if realm.password>
            <form id="kc-form-login" onsubmit="login.disabled = true; return true;" action="${url.loginAction}" method="post" novalidate="novalidate">
                <#if !usernameHidden??>
                    <div class="cg-form-group">
                        <label class="cg-label" for="username">
                            <#if !realm.loginWithEmailAllowed>Usuário<#elseif !realm.registrationEmailAsUsername>Usuário ou Email<#else>Email</#if>
                        </label>
                        <input id="username" class="cg-input" name="username" value="${login.username!''}" type="text" autofocus autocomplete="username" placeholder="Digite seu usuário"/>
                        <#if messagesPerField.existsError('username','password')>
                            <span class="cg-input-error">${messagesPerField.getFirstError('username','password')}</span>
                        </#if>
                    </div>
                </#if>

                <div class="cg-form-group">
                    <label class="cg-label" for="password">Senha</label>
                    <div class="cg-password-wrapper">
                        <input id="password" class="cg-input" name="password" type="password" autocomplete="current-password" placeholder="Digite sua senha"/>
                        <button class="cg-password-toggle" type="button" aria-label="Mostrar senha"
                                data-password-toggle data-icon-show="fa-eye" data-icon-hide="fa-eye-slash"
                                data-label-show="Mostrar" data-label-hide="Ocultar"
                                aria-controls="password" id="password-show-password"
                                onclick="var p=document.getElementById('password');p.type=p.type==='password'?'text':'password';this.textContent=p.type==='password'?'👁':'👁‍🗨';">
                            👁
                        </button>
                    </div>
                </div>

                <#if realm.rememberMe && !usernameHidden??>
                    <div class="cg-form-group cg-row">
                        <label class="cg-checkbox-label">
                            <input type="checkbox" id="rememberMe" name="rememberMe" <#if login.rememberMe??>checked</#if>>
                            <span>Lembrar de mim</span>
                        </label>
                        <#if realm.resetPasswordAllowed>
                            <a class="cg-link" href="${url.loginResetCredentialsUrl}">Esqueceu a senha?</a>
                        </#if>
                    </div>
                <#else>
                    <#if realm.resetPasswordAllowed>
                        <div class="cg-form-group" style="text-align: right;">
                            <a class="cg-link" href="${url.loginResetCredentialsUrl}">Esqueceu a senha?</a>
                        </div>
                    </#if>
                </#if>

                <input type="hidden" id="id-hidden-input" name="credentialId" <#if auth.selectedCredential?has_content>value="${auth.selectedCredential}"</#if>/>

                <div class="cg-form-group">
                    <button id="kc-login" class="cg-btn-primary" name="login" type="submit">
                        🚀 Entrar e Jogar
                    </button>
                </div>
            </form>
        </#if>
    <#elseif section = "info">
        <#if realm.password && realm.registrationAllowed && !registrationDisabled??>
            <div class="cg-register-link">
                Não tem conta? <a href="${url.registrationUrl}">Criar conta</a>
            </div>
        </#if>
    </#if>

</@layout.registrationLayout>
