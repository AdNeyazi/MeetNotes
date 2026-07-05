class Meeting < ApplicationRecord
  belongs_to :user

  MODES = %w[audio video].freeze
  DEFAULT_NOTES = { "requirements" => [], "action_items" => [] }.freeze

  validates :title, length: { maximum: 200 }
  validates :participants, length: { maximum: 500 }
  validates :mode, inclusion: { in: MODES }
  validates :duration_sec, numericality: { greater_than_or_equal_to: 0, only_integer: true }

  scope :recent, -> { order(created_at: :desc) }

  before_validation :apply_defaults

  private

  def apply_defaults
    self.notes = DEFAULT_NOTES.merge(notes.is_a?(Hash) ? notes.stringify_keys : {})
    self.title = "Untitled meeting" if title.blank?
    self.participants ||= ""
    self.mode ||= "audio"
    self.duration_sec ||= 0
    self.duration_label ||= "00:00"
    self.transcript ||= ""
  end
end
