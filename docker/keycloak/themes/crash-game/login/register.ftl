<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=messagesPerField.exists('global') displayRequiredFields=false; section>

    <#if section = "header">
        Criar sua conta
    <#elseif section = "form">
        <form id="kc-register-form" action="${url.registrationAction}" method="post" novalidate="novalidate">

            <#if !realm.registrationEmailAsUsername>
            <div class="cg-form-group">
                <label class="cg-label" for="username">Usuário</label>
                <input id="username" class="cg-input" name="username" type="text"
                       value="${(register.formData.username!'')}" autocomplete="username"
                       placeholder="Escolha um nome de usuário" autofocus/>
                <#if messagesPerField.existsError('username')>
                    <span class="cg-input-error">${messagesPerField.getFirstError('username')}</span>
                </#if>
            </div>
            </#if>

            <div class="cg-form-group">
                <label class="cg-label" for="email">Email</label>
                <input id="email" class="cg-input" name="email" type="email"
                       value="${(register.formData.email!'')}" autocomplete="email"
                       placeholder="seu@email.com"/>
                <#if messagesPerField.existsError('email')>
                    <span class="cg-input-error">${messagesPerField.getFirstError('email')}</span>
                </#if>
            </div>

            <div class="cg-form-row">
                <div class="cg-form-group cg-form-half">
                    <label class="cg-label" for="firstName">Nome</label>
                    <input id="firstName" class="cg-input" name="firstName" type="text"
                           value="${(register.formData.firstName!'')}" placeholder="Nome"/>
                    <#if messagesPerField.existsError('firstName')>
                        <span class="cg-input-error">${messagesPerField.getFirstError('firstName')}</span>
                    </#if>
                </div>
                <div class="cg-form-group cg-form-half">
                    <label class="cg-label" for="lastName">Sobrenome</label>
                    <input id="lastName" class="cg-input" name="lastName" type="text"
                           value="${(register.formData.lastName!'')}" placeholder="Sobrenome"/>
                    <#if messagesPerField.existsError('lastName')>
                        <span class="cg-input-error">${messagesPerField.getFirstError('lastName')}</span>
                    </#if>
                </div>
            </div>

            <#if passwordRequired??>
            <div class="cg-form-group">
                <label class="cg-label" for="password">Senha</label>
                <div class="cg-password-wrapper">
                    <input id="password" class="cg-input" name="password" type="password"
                           autocomplete="new-password" placeholder="Mínimo 8 caracteres"/>
                </div>
                <#if messagesPerField.existsError('password')>
                    <span class="cg-input-error">${messagesPerField.getFirstError('password')}</span>
                </#if>
            </div>

            <div class="cg-form-group">
                <label class="cg-label" for="password-confirm">Confirmar Senha</label>
                <div class="cg-password-wrapper">
                    <input id="password-confirm" class="cg-input" name="password-confirm" type="password"
                           autocomplete="new-password" placeholder="Repita a senha"/>
                </div>
                <#if messagesPerField.existsError('password-confirm')>
                    <span class="cg-input-error">${messagesPerField.getFirstError('password-confirm')}</span>
                </#if>
            </div>
            </#if>

            <div class="cg-form-group">
                <button class="cg-btn-primary" type="submit" id="kc-register">
                    ✨ Criar Conta
                </button>
            </div>

            <div class="cg-register-link" style="margin-top: 1rem;">
                Já tem uma conta? <a href="${url.loginUrl}">Entrar</a>
            </div>
        </form>
    <#elseif section = "info">
    </#if>

</@layout.registrationLayout>
