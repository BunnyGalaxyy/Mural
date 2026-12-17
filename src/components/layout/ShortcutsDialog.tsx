import { Modal } from '../ui/Modal';
import { Kbd } from '../ui/Kbd';
import { Icon } from '../icons';

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const groups = [
  {
    title: 'Geral',
    icon: 'sparkles' as const,
    items: [
      { keys: ['Ctrl', 'K'], mac: ['⌘', 'K'], label: 'Buscar quadros e conteúdo' },
      { keys: ['Ctrl', 'B'], mac: ['⌘', 'B'], label: 'Alternar barra lateral' },
      { keys: ['?'], label: 'Abrir esta lista de atalhos' },
      { keys: ['Esc'], label: 'Fechar diálogos ou limpar seleção' },
    ],
  },
  {
    title: 'No quadro',
    icon: 'board' as const,
    items: [
      { keys: ['N'], label: 'Nova nota' },
      { keys: ['L'], label: 'Nova lista' },
      { keys: ['T'], label: 'Novo título' },
      { keys: ['K'], label: 'Novo link' },
      { keys: ['I'], label: 'Adicionar imagem' },
      { keys: ['Ctrl', 'V'], mac: ['⌘', 'V'], label: 'Colar imagem copiada' },
      { keys: ['B'], label: 'Novo quadro aninhado' },
      { keys: ['C'], label: 'Novo bloco de cor' },
      { keys: ['F'], label: 'Modo de visualização' },
    ],
  },
  {
    title: 'Editando texto',
    icon: 'note' as const,
    items: [
      { keys: ['Ctrl', 'B'], mac: ['⌘', 'B'], label: 'Negrito na nota ou no título' },
      { keys: ['Ctrl', 'I'], mac: ['⌘', 'I'], label: 'Itálico na nota ou no título' },
    ],
  },
  {
    title: 'Seleção e navegação',
    icon: 'move' as const,
    items: [
      { keys: ['↑', '↓', '←', '→'], label: 'Mover o cartão selecionado (ou o grupo)' },
      { keys: ['Shift', '↑↓←→'], label: 'Mover em passos maiores' },
      { keys: ['Shift', 'Clique'], label: 'Adicionar ou remover cartão da seleção' },
      { keys: ['Alt', '↑↓←→'], label: 'Redimensionar o cartão' },
      { keys: ['Ctrl', 'D'], mac: ['⌘', 'D'], label: 'Duplicar cartão selecionado' },
      { keys: ['Ctrl', 'Z'], mac: ['⌘', 'Z'], label: 'Desfazer a última alteração' },
      { keys: ['Ctrl', 'Shift', 'Z'], mac: ['⌘', 'Shift', 'Z'], label: 'Refazer a alteração desfeita' },
      { keys: ['Ctrl', 'Y'], label: 'Refazer a alteração desfeita (Windows)' },
      { keys: ['Delete'], label: 'Excluir cartões selecionados (com desfazer)' },
      { keys: ['Enter'], label: 'Abrir quadro ou link selecionado' },
    ],
  },
];

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);

  return (
    <Modal
      open={open}
      title="Atalhos do teclado"
      description="Atalhos funcionam quando você não está digitando em um campo."
      onClose={onClose}
      size="lg"
    >
      <div className="shortcut-groups">
        {groups.map((group) => (
          <section key={group.title} className="shortcut-group">
            <h3 className="shortcut-group__title">
              <Icon name={group.icon} size={16} />
              {group.title}
            </h3>
            <dl className="shortcut-list">
              {group.items.map((item) => (
                <div key={item.label} className="shortcut-list__row">
                  <dt>{item.label}</dt>
                  <dd>
                    {('mac' in item && isMac && item.mac ? item.mac : item.keys).map((key, index) => (
                      <span key={`${key}-${index}`} className="shortcut-list__key">
                        <Kbd>{key}</Kbd>
                        {index < (('mac' in item && isMac && item.mac ? item.mac : item.keys).length - 1) && (
                          <span className="shortcut-list__plus">+</span>
                        )}
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Modal>
  );
}
