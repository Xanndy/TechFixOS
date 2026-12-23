# TechFix OS — App de Assistência Técnica (Android APK & Web)

## Novidades incluídas
- **Backup e Restauração (JSON):** na aba **Reset & Dados**, você pode clicar em **Fazer Backup** (baixa `techfix-backup-AAAA-MM-DD.json`) ou **Importar Backup** para restaurar todos os registros (clientes, OS, garantias, assinaturas e dados da assistência).
- **Senha por desenho com trava e confirmação:**
  - Botões **Salvar Desenho** e **Limpar** no campo de desenho da senha.
  - Ao limpar, pede confirmação (`Tem certeza que deseja limpar o desenho da senha?`).
  - Após desenhar/salvar, clicar em qualquer lugar no canvas **não desfaz** o desenho — só é apagado ao clicar em **Limpar** e confirmar.
- **Dados da assistência editáveis:** nome, telefone, garantia em meses e assinatura da empresa.
- **Central de Reset:** limpeza segura digitando `Reset`.

## Como gerar o APK no GitHub
1. Crie um repositório no GitHub e envie todos os arquivos desta pasta (incluindo a pasta oculta `.github/workflows/build-apk.yml`).
2. Acesse a aba **Actions** no seu repositório.
3. Clique no workflow **Build Android APK (TechFix OS)** e execute (**Run workflow**) caso não tenha iniciado automaticamente no push.
4. Ao finalizar, baixe o artefato **TechFix-OS-APK** contendo o arquivo `app-debug.apk`.
