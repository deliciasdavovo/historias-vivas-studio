# Gerar vídeos do Agnes pelo site

O site é público (GitHub Pages), então a chave da API **não pode** ficar nele: qualquer pessoa poderia copiá-la. Por isso existe este pequeno servidor gratuito no Cloudflare. Ele guarda a chave em segredo, e o site conversa só com ele, usando uma senha sua.

```
site (botão ⚡ Gerar no Agnes) → seu servidor Cloudflare (guarda a chave) → API Agnes Video 2.5 Flash
```

## 1. Criar o servidor (uma vez, uns 5 minutos)

1. Crie uma conta grátis em https://dash.cloudflare.com/sign-up
2. No menu, vá em **Compute (Workers)** → **Workers & Pages** → **Create** → **Create Worker**.
3. Dê o nome `agnes-historias` e clique em **Deploy**.
4. Clique em **Edit code**, apague tudo o que estiver lá, cole o conteúdo do arquivo [`worker.js`](worker.js) e clique em **Deploy**.
5. Volte para o worker → **Settings** → **Variables and Secrets** → **Add**, e crie dois itens do tipo **Secret**:
   - `AGNES_API_KEY`: a sua chave da Agnes.
   - `SENHA_SITE`: uma senha que você inventa (é ela que você vai digitar no site).
6. Copie o endereço do worker, algo como `https://agnes-historias.SEU-NOME.workers.dev`.

## 2. Ligar o site ao servidor

1. Abra o site → **Ferramentas** → **Gerar vídeos pelo Agnes**.
2. Cole o endereço do worker e a senha, clique em **Salvar** e depois em **Testar conexão**. Tem que aparecer “✓ Conectado”.

Isso fica guardado só no aparelho em que você configurou. Num celular novo, é só repetir este passo.

## 3. Gerar uma cena

Abra a história → escolha a cena → **⚡ Gerar no Agnes**.

- O site manda o prompt da cena em 9:16, 720P, com a duração da cena (de 4 a 12 s).
- Se a história tiver guias de personagens publicados (imagens no GitHub), até 5 imagens vão junto como referência (modo `reference`). O site avisa o Agnes de que essas imagens são o “guia de personagens anexado” que o prompt cita. Imagens anexadas só no navegador não vão, porque o Agnes precisa de um link público.
- Enquanto gera, a cena fica “Em andamento”. Quando o vídeo fica pronto, o site baixa o arquivo, salva na cena (no próprio aparelho, como um vídeo anexado) e marca a cena como “Gerado”.
- Pode fechar a página: quando você abrir de novo, ele continua acompanhando o pedido.

## Limites da Agnes Video 2.5 Flash

- Resolução fixa em 720P, de 4 a 12 segundos e no máximo 5 imagens de referência.
- O número de pedidos por minuto é limitado e muda conforme o plano. Gere uma cena de cada vez.
- O preço e a gratuidade são definidos pela Agnes. Confira no painel da Agnes antes de gerar muitas cenas.

## Segurança

- Nunca coloque a chave da Agnes no site, em arquivos do repositório ou em mensagens.
- Se a chave vazar, gere outra no painel da Agnes e troque o segredo `AGNES_API_KEY` no Cloudflare.
- O servidor só aceita pedidos vindos de `https://deliciasdavovo.github.io` e que tragam a senha certa. Para usar o site em outro endereço, crie no worker a variável `ORIGEM` com esse endereço.
