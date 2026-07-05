class User < ApplicationRecord
  has_many :meetings, dependent: :destroy

  has_secure_password

  validates :email,
            presence: true,
            uniqueness: { case_sensitive: false },
            format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :name, presence: true, length: { maximum: 80 }
  validates :password, length: { minimum: 6, maximum: 128 }, if: -> { password.present? }

  before_validation :normalize_email

  private

  def normalize_email
    self.email = email.to_s.downcase.strip if email.present?
  end
end
