class CreateMeetings < ActiveRecord::Migration[8.1]
  def change
    create_table :meetings, id: :uuid do |t|
      t.references :user, null: false, foreign_key: true, type: :uuid
      t.string :title, null: false, default: "Untitled meeting"
      t.string :participants, null: false, default: ""
      t.date :date
      t.string :mode, null: false, default: "audio"
      t.integer :duration_sec, null: false, default: 0
      t.string :duration_label, null: false, default: "00:00"
      t.text :transcript, null: false, default: ""
      t.jsonb :notes, null: false, default: {}

      t.timestamps
    end

    add_index :meetings, %i[user_id created_at]
  end
end
