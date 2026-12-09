-- Cadastro de usuarios (idempotente para PostgreSQL)
INSERT INTO usuarios (id, email, senha, role)
VALUES
(1, 'admin@universidade.com',
'$2y$10$pMpvjsiwC4vouZ8WzaUGUeYcQPR4Z.ebdxhNUBXobvywl6ppkjd4S',
'ADMIN'),
(2, 'usuario@universidade.com',
'$2y$10$pMpvjsiwC4vouZ8WzaUGUeYcQPR4Z.ebdxhNUBXobvywl6ppkjd4S',
'USUARIO')
ON CONFLICT (id) DO NOTHING;

-- Cadastro de categorias (idempotente para PostgreSQL)
INSERT INTO categorias (id, nome, descricao)
VALUES
(1, 'Eletronicos', 'Aparelhos eletronicos'),
(2, 'Documentos', 'Documentos pessoais'),
(3, 'Acessorios', 'Objetos de uso pessoal'),
(4, 'Materiais escolares', 'Materiais de estudo')
ON CONFLICT (id) DO NOTHING;

-- Cadastro de objetos (idempotente para PostgreSQL)
INSERT INTO objetos
(id, nome, descricao, local_encontrado, data_encontrado, situacao, categoria_id, usuario_id)
VALUES
(1, 'Celular', 'Celular preto', 'Biblioteca', '2026-12-01', 'DISPONIVEL', 1, 1),
(2, 'Carteira', 'Carteira marrom', 'Cantina', '2026-12-02', 'DISPONIVEL', 3, 1),
(3, 'Chave', 'Chave com chaveiro azul', 'Estacionamento', '2026-12-03', 'DEVOLVIDO', 3, 1),
(4, 'Mochila', 'Mochila preta', 'Sala de aula', '2026-12-04', 'DISPONIVEL', 4, 1)
ON CONFLICT (id) DO NOTHING;

-- Sincroniza sequencias IDENTITY do PostgreSQL apos insercoes com ID explicito
SELECT setval(pg_get_serial_sequence('usuarios', 'id'), COALESCE((SELECT MAX(id) FROM usuarios), 1), true);
SELECT setval(pg_get_serial_sequence('categorias', 'id'), COALESCE((SELECT MAX(id) FROM categorias), 1), true);
SELECT setval(pg_get_serial_sequence('objetos', 'id'), COALESCE((SELECT MAX(id) FROM objetos), 1), true);
