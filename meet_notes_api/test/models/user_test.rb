require "test_helper"

class UserTest < ActiveSupport::TestCase
  test "normalizes email to lowercase" do
    user = User.create!(email: "  MixedCase@Example.COM  ", name: "Test", password: "secret123")

    assert_equal "mixedcase@example.com", user.email
  end

  test "requires unique email case-insensitively" do
    User.create!(email: "same@example.com", name: "First", password: "secret123")
    duplicate = User.new(email: "SAME@example.com", name: "Second", password: "secret123")

    assert_not duplicate.valid?
    assert_includes duplicate.errors[:email], "has already been taken"
  end

  test "requires password with minimum length on create" do
    user = User.new(email: "shortpw@example.com", name: "Test", password: "abc")

    assert_not user.valid?
    assert_includes user.errors[:password], "is too short (minimum is 6 characters)"
  end

  test "authenticates with bcrypt password" do
    user = User.create!(email: "auth@example.com", name: "Test", password: "secret123")

    assert user.authenticate("secret123")
    assert_not user.authenticate("wrong")
  end

  test "destroys meetings when user is destroyed" do
    user = User.create!(email: "cascade@example.com", name: "Test", password: "secret123")
    meeting = user.meetings.create!(title: "Cascade test")

    assert_difference -> { Meeting.count }, -1 do
      user.destroy!
    end

    assert_not Meeting.exists?(meeting.id)
  end
end
